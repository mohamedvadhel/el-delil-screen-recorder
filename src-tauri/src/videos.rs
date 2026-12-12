//! Vidéos enregistrées, écrites au fil de l'eau dans le dossier Vidéos/Studio Tableau.
//!
//! L'interface n'envoie que des noms de fichiers (jamais des chemins) : chaque nom est vérifié,
//! et Rust seul sait où est le dossier. Les octets arrivent bruts (corps binaire de l'appel IPC,
//! sans passer par JSON), avec leur position dans le fichier (le MP4 réécrit son en-tête à la fin).

use std::collections::HashMap;
use std::fs::{self, File};
use std::io::{Seek, SeekFrom, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Mutex;
use std::time::UNIX_EPOCH;

use serde::Serialize;
use tauri::ipc::{InvokeBody, Request};
use tauri::{AppHandle, Manager, Runtime, State};

/// Nom du dossier, dans le dossier Vidéos de l'utilisateur.
pub const FOLDER: &str = "Studio Tableau";
/// Fichier des chapitres, à côté de chaque vidéo.
pub const CHAPTERS: &str = ".chapitres.txt";

/// Extensions des vidéos que l'application écrit.
const VIDEO_EXT: [&str; 2] = ["mp4", "webm"];

/// Un nom de vidéo acceptable : un simple nom de fichier, sans dossier, en .mp4 ou .webm.
pub fn is_safe_name(name: &str) -> bool {
    let ext_ok = Path::new(name)
        .extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| VIDEO_EXT.contains(&e.to_ascii_lowercase().as_str()));
    ext_ok
        && name.len() <= 200
        && !name.starts_with('.')
        && !name.contains(['/', '\\', ':', '\0'])
        && !name.chars().any(char::is_control)
}

fn check(name: &str) -> Result<(), String> {
    if is_safe_name(name) {
        Ok(())
    } else {
        Err(format!("nom de vidéo refusé : {name}"))
    }
}

fn io(e: std::io::Error) -> String {
    e.to_string()
}

/// Dossier des vidéos, créé au besoin. Sans dossier Vidéos déclaré (Linux minimal), ~/Videos.
pub fn folder<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    let paths = app.path();
    let base = paths
        .video_dir()
        .or_else(|_| paths.home_dir().map(|h| h.join("Videos")))
        .map_err(|e| e.to_string())?;
    let dir = base.join(FOLDER);
    fs::create_dir_all(&dir).map_err(io)?;
    Ok(dir)
}

struct Open {
    file: File,
    path: PathBuf,
    /// Taille écrite (fin la plus lointaine atteinte).
    size: u64,
}

/// Vidéos en cours d'écriture, par numéro.
#[derive(Default)]
pub struct Writers {
    next: AtomicU32,
    open: Mutex<HashMap<u32, Open>>,
}

impl Writers {
    fn lock(&self) -> std::sync::MutexGuard<'_, HashMap<u32, Open>> {
        self.open.lock().unwrap_or_else(|e| e.into_inner())
    }
}

/// Écrit `data` à la position `at` et rend la nouvelle taille du fichier.
fn write_at<W: Write + Seek>(w: &mut W, size: u64, at: u64, data: &[u8]) -> std::io::Result<u64> {
    w.seek(SeekFrom::Start(at))?;
    w.write_all(data)?;
    Ok(size.max(at + data.len() as u64))
}

#[derive(Serialize)]
pub struct VideoEntry {
    name: String,
    size: u64,
    /// Date de modification, en millisecondes depuis 1970.
    date: u64,
    chapters: String,
}

/// Liste les vidéos d'un dossier (pas les fichiers vides ni ceux d'autres types).
pub fn list_dir(dir: &Path) -> Vec<VideoEntry> {
    let Ok(entries) = fs::read_dir(dir) else {
        return Vec::new();
    };
    let mut out: Vec<VideoEntry> = entries
        .flatten()
        .filter_map(|e| {
            let name = e.file_name().into_string().ok()?;
            let meta = e.metadata().ok()?;
            if !meta.is_file() || meta.len() == 0 || !is_safe_name(&name) {
                return None;
            }
            let date = meta
                .modified()
                .ok()
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                .map_or(0, |d| d.as_millis() as u64);
            let chapters =
                fs::read_to_string(dir.join(format!("{name}{CHAPTERS}"))).unwrap_or_default();
            Some(VideoEntry {
                name,
                size: meta.len(),
                date,
                chapters,
            })
        })
        .collect();
    out.sort_by(|a, b| b.date.cmp(&a.date).then_with(|| a.name.cmp(&b.name)));
    out
}

/// Ouvre le dossier des vidéos dans l'explorateur de fichiers.
#[tauri::command]
pub fn videos_open_folder<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    tauri_plugin_opener::open_path(folder(&app)?, None::<&str>).map_err(|e| e.to_string())
}

/// Crée (ou vide) une vidéo et rend son numéro d'écriture.
#[tauri::command]
pub fn video_open<R: Runtime>(
    app: AppHandle<R>,
    writers: State<'_, Writers>,
    name: String,
) -> Result<u32, String> {
    check(&name)?;
    let path = folder(&app)?.join(&name);
    let file = File::create(&path).map_err(io)?;
    let id = writers.next.fetch_add(1, Ordering::Relaxed);
    writers.lock().insert(
        id,
        Open {
            file,
            path,
            size: 0,
        },
    );
    Ok(id)
}

/// Écrit un morceau : corps binaire, en-têtes `x-id` et `x-position`.
#[tauri::command]
pub fn video_write(request: Request<'_>, writers: State<'_, Writers>) -> Result<u64, String> {
    let header = |k: &str| -> Result<u64, String> {
        request
            .headers()
            .get(k)
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.parse().ok())
            .ok_or_else(|| format!("en-tête {k} manquant"))
    };
    let (id, at) = (header("x-id")?, header("x-position")?);
    let InvokeBody::Raw(data) = request.body() else {
        return Err("corps binaire attendu".into());
    };
    let id = u32::try_from(id).map_err(|_| "numéro invalide".to_string())?;
    let mut open = writers.lock();
    let v = open.get_mut(&id).ok_or("vidéo fermée")?;
    v.size = write_at(&mut v.file, v.size, at, data).map_err(io)?;
    Ok(v.size)
}

/// Termine l'écriture (données sur le disque) ; `keep: false` supprime le fichier commencé.
#[tauri::command]
pub fn video_close(writers: State<'_, Writers>, id: u32, keep: bool) -> Result<(), String> {
    let Some(v) = writers.lock().remove(&id) else {
        return Ok(());
    };
    if keep {
        v.file.sync_all().map_err(io)
    } else {
        drop(v.file);
        fs::remove_file(&v.path).map_err(io)
    }
}

/// Lit une vidéo (montage : couper, refaire une étape), en binaire brut.
#[tauri::command]
pub fn video_read<R: Runtime>(
    app: AppHandle<R>,
    name: String,
) -> Result<tauri::ipc::Response, String> {
    check(&name)?;
    let bytes = fs::read(folder(&app)?.join(&name)).map_err(io)?;
    Ok(tauri::ipc::Response::new(bytes))
}

#[tauri::command]
pub fn video_chapters<R: Runtime>(
    app: AppHandle<R>,
    name: String,
    text: String,
) -> Result<(), String> {
    check(&name)?;
    fs::write(folder(&app)?.join(format!("{name}{CHAPTERS}")), text).map_err(io)
}

#[tauri::command]
pub fn video_list<R: Runtime>(app: AppHandle<R>) -> Result<Vec<VideoEntry>, String> {
    Ok(list_dir(&folder(&app)?))
}

#[tauri::command]
pub fn video_remove<R: Runtime>(app: AppHandle<R>, name: String) -> Result<(), String> {
    check(&name)?;
    let dir = folder(&app)?;
    for p in [dir.join(&name), dir.join(format!("{name}{CHAPTERS}"))] {
        match fs::remove_file(p) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => return Err(io(e)),
            _ => {}
        }
    }
    Ok(())
}

/// Montre la vidéo dans l'explorateur de fichiers (Finder, Explorateur, gestionnaire Linux).
#[tauri::command]
pub fn video_reveal<R: Runtime>(app: AppHandle<R>, name: String) -> Result<(), String> {
    check(&name)?;
    let path = folder(&app)?.join(&name);
    tauri_plugin_opener::reveal_item_in_dir(path).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    #[test]
    fn noms_acceptes_et_refuses() {
        for ok in ["Cours 1 — dérivées 2026-12-12.mp4", "a.webm", "x.MP4"] {
            assert!(is_safe_name(ok), "{ok}");
        }
        for ko in [
            "",
            "../a.mp4",
            "a/b.mp4",
            "a\\b.mp4",
            "C:a.mp4",
            ".cache.mp4",
            "a.mp4.chapitres.txt",
            "a.exe",
            "a\n.mp4",
            &"x".repeat(201),
        ] {
            assert!(!is_safe_name(ko), "{ko:?}");
        }
    }

    #[test]
    fn ecriture_a_une_position_puis_reecriture_de_l_en_tete() {
        let mut c = Cursor::new(Vec::new());
        let mut size = write_at(&mut c, 0, 0, b"????data").unwrap();
        size = write_at(&mut c, size, 8, b"more").unwrap();
        // le MP4 revient au début pour écrire l'en-tête : la taille ne diminue pas
        size = write_at(&mut c, size, 0, b"moov").unwrap();
        assert_eq!(size, 12);
        assert_eq!(c.into_inner(), b"moovdatamore");
    }

    #[test]
    fn liste_les_videos_avec_leurs_chapitres() {
        let dir = std::env::temp_dir().join(format!("studio-videos-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join("a.mp4"), b"1234").unwrap();
        fs::write(dir.join(format!("a.mp4{CHAPTERS}")), "00:00 Début").unwrap();
        fs::write(dir.join("vide.mp4"), b"").unwrap();
        fs::write(dir.join("notes.txt"), b"x").unwrap();
        let list = list_dir(&dir);
        fs::remove_dir_all(&dir).unwrap();
        assert_eq!(list.len(), 1);
        assert_eq!((list[0].name.as_str(), list[0].size), ("a.mp4", 4));
        assert_eq!(list[0].chapters, "00:00 Début");
    }
}
