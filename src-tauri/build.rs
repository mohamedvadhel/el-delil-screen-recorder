/// Commandes de l'application : déclarées ici, elles ne sont permises qu'aux fenêtres dont la
/// capacité les cite (capabilities/default.json) ; la fenêtre présentateur n'en a aucune.
const COMMANDS: &[&str] = &[
    "start_companion",
    "companion_frame",
    "take_opened_files",
    "videos_open_folder",
    "video_open",
    "video_write",
    "video_close",
    "video_read",
    "video_chapters",
    "video_list",
    "video_remove",
    "video_reveal",
];

fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(COMMANDS)),
    )
    .expect("échec de la préparation du build Tauri");
}
