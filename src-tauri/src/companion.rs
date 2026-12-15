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
