//! Studio Tableau, application de bureau.
//!
//! Rust ne fait que ce que le navigateur ne sait pas faire : menu natif, fichiers reçus au
//! lancement (double-clic sur un cours), vidéos écrites dans le dossier Vidéos, une seule
//! instance, position des fenêtres.
//! Toute la logique de l'application reste dans `src/` (TypeScript), partagée avec la version web.

mod companion;
mod files;
mod menu;
mod videos;

use std::path::PathBuf;
use std::sync::Mutex;

use tauri::{AppHandle, Emitter, Manager, Runtime, State};
use tauri_plugin_fs::FsExt;

/// Fichiers de cours reçus avant que l'interface soit prête à les ouvrir.
#[derive(Default)]
struct Pending(Mutex<PendingState>);

#[derive(Default)]
struct PendingState {
    /// L'interface a demandé les fichiers en attente : les suivants lui sont envoyés directement.
    ready: bool,
    files: Vec<PathBuf>,
}

impl Pending {
    fn lock(&self) -> std::sync::MutexGuard<'_, PendingState> {
        self.0.lock().unwrap_or_else(|e| e.into_inner())
    }
    /// Garde les fichiers si l'interface n'est pas prête ; sinon les rend pour un envoi immédiat.
    fn hold_or_pass(&self, mut paths: Vec<PathBuf>) -> Vec<PathBuf> {
        let mut st = self.lock();
        if st.ready {
            return paths;
        }
        st.files.append(&mut paths);
        Vec::new()
    }
    fn take(&self) -> Vec<PathBuf> {
        let mut st = self.lock();
        st.ready = true;
        std::mem::take(&mut st.files)
    }
}

/// Autorise la lecture des fichiers reçus (portée du module fs) et les transforme en texte.
fn allow<R: Runtime>(app: &AppHandle<R>, paths: &[PathBuf]) -> Vec<String> {
    let scope = app.fs_scope();
    paths
        .iter()
        .filter_map(|p| {
            scope.allow_file(p).ok()?;
            p.to_str().map(str::to_owned)
        })
        .collect()
}

/// Fichiers reçus au lancement, une seule fois (l'interface les ouvre au démarrage).
#[tauri::command]
fn take_opened_files<R: Runtime>(app: AppHandle<R>, pending: State<'_, Pending>) -> Vec<String> {
    let paths = pending.take();
    allow(&app, &paths)
}

/// Fichiers reçus pendant que l'application tourne (seconde instance, macOS « Ouvrir avec »).
fn open_now<R: Runtime>(app: &AppHandle<R>, paths: Vec<PathBuf>) {
    if paths.is_empty() {
        return;
    }
    // interface pas encore chargée : elle les demandera au démarrage
    let paths = app.state::<Pending>().hold_or_pass(paths);
    if paths.is_empty() {
        return;
    }
    let list = allow(app, &paths);
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
    let _ = app.emit_to("main", "open-files", list);
}

pub fn run() {
    let mut builder = tauri::Builder::default();

    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        // une seule fenêtre : un double-clic sur un cours l'ouvre dans l'application déjà lancée
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, argv, cwd| {
            open_now(app, files::lesson_paths(argv, &PathBuf::from(cwd)));
        }));
    }

    let app = builder
        .plugin(tauri_plugin_window_state::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(companion::Companion::default())
        .manage(Pending::default())
        .manage(videos::Writers::default())
        .menu(menu::build)
        .on_menu_event(|app, event| {
            let id = event.id().as_ref();
            if id == menu::FULLSCREEN {
                if let Some(w) = app.get_webview_window("main") {
                    let full = w.is_fullscreen().unwrap_or(false);
                    let _ = w.set_fullscreen(!full);
                }
            } else {
                let _ = app.emit_to("main", "menu", id);
            }
        })
        .setup(|app| {
            let cwd = std::env::current_dir().unwrap_or_default();
            let paths = files::lesson_paths(std::env::args(), &cwd);
            let _ = app.state::<Pending>().hold_or_pass(paths);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            companion::start_companion,
            companion::companion_frame,
            take_opened_files,
            videos::videos_open_folder,
            videos::video_open,
            videos::video_write,
            videos::video_close,
            videos::video_read,
            videos::video_chapters,
            videos::video_list,
            videos::video_remove,
            videos::video_reveal
        ])
        .build(tauri::generate_context!())
        .expect("impossible de démarrer Studio Tableau");

    app.run(|_app, _event| {
        // macOS : fichiers ouverts depuis le Finder pendant que l'application tourne
        #[cfg(target_os = "macos")]
        if let tauri::RunEvent::Opened { urls } = _event {
            let paths = urls
                .iter()
                .filter_map(|u| u.to_file_path().ok())
                .filter(|p| files::is_lesson_file(p) && p.is_file())
                .collect();
            open_now(_app, paths);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fichiers_gardes_jusqu_a_ce_que_l_interface_soit_prete() {
        let p = Pending::default();
        assert!(p.hold_or_pass(vec![PathBuf::from("a.md")]).is_empty());
        assert!(p.hold_or_pass(vec![PathBuf::from("b.md")]).is_empty());
        assert_eq!(p.take(), vec![PathBuf::from("a.md"), PathBuf::from("b.md")]);
        // ensuite : envoi direct, plus rien en attente
        assert_eq!(
            p.hold_or_pass(vec![PathBuf::from("c.md")]),
            vec![PathBuf::from("c.md")]
        );
        assert!(p.take().is_empty());
    }
}
