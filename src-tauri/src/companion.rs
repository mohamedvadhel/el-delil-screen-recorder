//! Seul le programme fourni avec Studio peut être lancé, sans argument de l’utilisateur.
use std::process::Child;
use std::sync::Mutex;
use tauri::{AppHandle, Manager, Runtime, State};

#[derive(Default)]
pub struct Companion(Mutex<Option<Child>>);

#[tauri::command]
pub async fn start_companion<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, Companion>,
) -> Result<(), String> {
    use std::io::{BufRead, BufReader};
    use std::process::{Command, Stdio};

    let dir = app
        .path()
        .resource_dir()
        .map_err(|e| e.to_string())?
        .join("mobile");
    let mut slot = state.0.lock().map_err(|_| "service")?;
    if let Some(mut old) = slot.take() {
        let _ = old.kill();
        let _ = old.wait();
    }
    let mut cmd = Command::new(dir.join("runtime/node.exe"));
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
    }
    let mut child = cmd
        .current_dir(dir)
        .env_remove("NODE_OPTIONS")
        .env_remove("NODE_PATH")
        .args(["scripts/companion.mjs", "--wifi"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "service")?;
    let mut line = String::new();
    if let Some(out) = child.stdout.take() {
        let _ = BufReader::new(out).read_line(&mut line);
    }
    if line.trim() != "ready" {
        let _ = child.kill();
        let _ = child.wait();
        return Err(line.trim().into());
    }
    *slot = Some(child);
    Ok(())
}

/// Une seule opération fixe sur la vue principale. Aucun accès au bureau Windows,
/// à une autre fenêtre ou à une méthode choisie par le client.
#[tauri::command]
pub async fn companion_frame<R: Runtime>(
    window: tauri::WebviewWindow<R>,
) -> Result<String, String> {
    if window.label() != "main" {
        return Err("window".into());
    }
    #[cfg(not(windows))]
    return Err("platform".into());
    #[cfg(windows)]
    {
        use std::sync::mpsc;
        use std::time::Duration;
        use webview2_com::CallDevToolsProtocolMethodCompletedHandler;
        use windows_core::w;

        let (tx, rx) = mpsc::channel();
        window
            .with_webview(move |view| {
                let handler = CallDevToolsProtocolMethodCompletedHandler::create(Box::new(
                    move |status, json| {
                        if status.is_ok() {
                            let _ = tx.send(json);
                        }
                        Ok(())
                    },
                ));
                // SAFETY: le contrôleur COM reste sur le thread de la vue. Seule
                // la réponse texte est transmise à la tâche de lecture.
                unsafe {
                    if let Ok(core) = view.controller().CoreWebView2() {
                        let _ = core.CallDevToolsProtocolMethod(
                            w!("Page.captureScreenshot"),
                            w!(r#"{"format":"jpeg","quality":78,"captureBeyondViewport":false}"#),
                            &handler,
                        );
                    }
                }
            })
            .map_err(|_| "webview")?;
        tauri::async_runtime::spawn_blocking(move || {
            let json = rx
                .recv_timeout(Duration::from_secs(4))
                .map_err(|_| "timeout")?;
            #[derive(serde::Deserialize)]
            struct Frame {
                data: String,
            }
            serde_json::from_str::<Frame>(&json)
                .map(|frame| frame.data)
                .map_err(|_| "image")
        })
        .await
        .map_err(|_| "worker")?
        .map_err(String::from)
    }
}
