//! Menu natif. Chaque commande est transmise à l'interface (événement `menu`), qui l'exécute
//! comme le bouton ou le raccourci correspondant : une seule logique, dans `src/`.
//!
//! Les raccourcis des menus sont limités aux combinaisons Ctrl/Cmd et aux touches de fonction :
//! les touches simples (Espace, flèches, lettres) restent à l'interface, qui les ignore pendant
//! la saisie d'un texte.

use tauri::menu::{Menu, MenuBuilder, MenuItemBuilder, PredefinedMenuItem, SubmenuBuilder};
use tauri::{AppHandle, Runtime};

/// Commandes envoyées à l'interface : (identifiant, libellé, raccourci).
pub const FILE: &[(&str, &str, Option<&str>)] = &[
    ("open", "Ouvrir…", Some("CmdOrCtrl+O")),
    ("save-as", "Enregistrer le cours sous…", Some("CmdOrCtrl+S")),
    ("library", "Bibliothèque…", Some("CmdOrCtrl+Shift+L")),
    ("share", "Partager ou imprimer…", Some("CmdOrCtrl+P")),
];
pub const VIEW: &[(&str, &str, Option<&str>)] = &[
    ("editor", "Éditeur du cours", Some("CmdOrCtrl+E")),
    ("camera", "Mode caméra", None),
    ("theme", "Thème suivant", None),
    ("font-up", "Agrandir le texte", Some("CmdOrCtrl+=")),
    ("font-down", "Réduire le texte", Some("CmdOrCtrl+-")),
];
pub const PLAY: &[(&str, &str, Option<&str>)] = &[
    ("primary", "Commencer ou étape suivante", None),
    ("back", "Étape précédente", None),
    ("pause", "Pause ou reprise", None),
    ("replay", "Rejouer l’étape", None),
    ("finish", "Terminer l’étape", None),
    ("rhythm", "Rythme et pauses…", None),
];
pub const VIDEO: &[(&str, &str, Option<&str>)] = &[
    ("record", "Enregistrer une vidéo…", None),
    ("videos", "Mes vidéos…", None),
    ("videos-folder", "Ouvrir le dossier des vidéos", None),
    (
        "presenter",
        "Fenêtre présentateur",
        Some("CmdOrCtrl+Shift+P"),
    ),
];
pub const HELP: &[(&str, &str, Option<&str>)] = &[("shortcuts", "Raccourcis clavier", Some("F1"))];

/// Identifiant traité par Rust, sans passer par l'interface.
pub const FULLSCREEN: &str = "fullscreen";

/// Toutes les commandes transmises à l'interface.
#[cfg(test)]
fn command_ids() -> impl Iterator<Item = &'static str> {
    [FILE, VIEW, PLAY, VIDEO, HELP]
        .into_iter()
        .flatten()
        .map(|(id, _, _)| *id)
}

pub fn build<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    let items = |list: &[(&'static str, &'static str, Option<&'static str>)]| {
        list.iter()
            .map(|(id, label, accel)| {
                let b = MenuItemBuilder::with_id(*id, *label);
                match accel {
                    Some(a) => b.accelerator(*a).build(app),
                    None => b.build(app),
                }
            })
            .collect::<tauri::Result<Vec<_>>>()
    };

    let mut file = SubmenuBuilder::new(app, "Fichier");
    for (i, it) in items(FILE)?.iter().enumerate() {
        if i == 2 {
            file = file.separator();
        }
        file = file.item(it);
    }
    #[cfg(not(target_os = "macos"))]
    {
        file = file
            .separator()
            .item(&PredefinedMenuItem::quit(app, Some("Quitter"))?);
    }

    let mut view = SubmenuBuilder::new(app, "Affichage");
    view = view.item(
        &MenuItemBuilder::with_id(FULLSCREEN, "Plein écran")
            .accelerator("F11")
            .build(app)?,
    );
    view = view.separator();
    for it in items(VIEW)? {
        view = view.item(&it);
    }

    let mut play = SubmenuBuilder::new(app, "Lecture");
    for it in items(PLAY)? {
        play = play.item(&it);
    }
    let mut video = SubmenuBuilder::new(app, "Vidéo");
    for it in items(VIDEO)? {
        video = video.item(&it);
    }
    let mut help = SubmenuBuilder::new(app, "Aide");
    for it in items(HELP)? {
        help = help.item(&it);
    }
    #[cfg(not(target_os = "macos"))]
    {
        help = help.separator().item(&PredefinedMenuItem::about(
            app,
            Some("À propos de Studio Tableau"),
            None,
        )?);
    }

    #[cfg_attr(not(target_os = "macos"), allow(unused_mut))]
    let mut menu = MenuBuilder::new(app);
    // macOS : menu de l'application et menu Édition (copier-coller dans les champs de texte)
    #[cfg(target_os = "macos")]
    {
        let app_menu = SubmenuBuilder::new(app, "Studio Tableau")
            .item(&PredefinedMenuItem::about(
                app,
                Some("À propos de Studio Tableau"),
                None,
            )?)
            .separator()
            .item(&PredefinedMenuItem::hide(
                app,
                Some("Masquer Studio Tableau"),
            )?)
            .item(&PredefinedMenuItem::hide_others(
                app,
                Some("Masquer les autres"),
            )?)
            .separator()
            .item(&PredefinedMenuItem::quit(
                app,
                Some("Quitter Studio Tableau"),
            )?)
            .build()?;
        let edit = SubmenuBuilder::new(app, "Édition")
            .item(&PredefinedMenuItem::undo(app, Some("Annuler"))?)
            .item(&PredefinedMenuItem::redo(app, Some("Rétablir"))?)
            .separator()
            .item(&PredefinedMenuItem::cut(app, Some("Couper"))?)
            .item(&PredefinedMenuItem::copy(app, Some("Copier"))?)
            .item(&PredefinedMenuItem::paste(app, Some("Coller"))?)
            .item(&PredefinedMenuItem::select_all(
                app,
                Some("Tout sélectionner"),
            )?)
            .build()?;
        menu = menu.item(&app_menu).item(&edit);
    }
    menu.item(&file.build()?)
        .item(&view.build()?)
        .item(&play.build()?)
        .item(&video.build()?)
        .item(&help.build()?)
        .build()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    #[test]
    fn identifiants_uniques() {
        let ids: Vec<_> = command_ids().collect();
        let set: HashSet<_> = ids.iter().collect();
        assert_eq!(ids.len(), set.len());
        assert!(!ids.contains(&FULLSCREEN));
    }

    #[test]
    fn raccourcis_sans_touche_simple() {
        for (_, _, accel) in [FILE, VIEW, PLAY, VIDEO, HELP].into_iter().flatten() {
            if let Some(a) = accel {
                assert!(a.contains("CmdOrCtrl") || a.starts_with('F'), "{a}");
            }
        }
    }
}
