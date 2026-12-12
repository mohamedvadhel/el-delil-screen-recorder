//! Fichiers de cours reçus au lancement (double-clic, « Ouvrir avec », glisser sur l'icône).
//!
//! Logique pure, sans Tauri : testée à part.

use std::collections::HashSet;
use std::path::{Path, PathBuf};

/// Extensions acceptées (comme le bouton « Ouvrir… » de l'application).
const EXTENSIONS: [&str; 3] = ["md", "txt", "zip"];

/// Le fichier a-t-il une extension de cours ?
pub fn is_lesson_file(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| EXTENSIONS.iter().any(|x| x.eq_ignore_ascii_case(e)))
}

/// Chemin d'un argument : chemin relatif, absolu ou URL `file://` (macOS).
fn to_path(arg: &str, cwd: &Path) -> Option<PathBuf> {
    if arg.starts_with('-') || arg.is_empty() {
        return None;
    }
    let raw = match arg.strip_prefix("file://") {
        Some(rest) => PathBuf::from(percent_decode(rest)),
        None if arg.contains("://") => return None,
        None => PathBuf::from(arg),
    };
    Some(if raw.is_absolute() {
        raw
    } else {
        cwd.join(raw)
    })
}

/// Valeur d'un chiffre hexadécimal.
fn hex(b: u8) -> Option<u8> {
    (b as char).to_digit(16).map(|d| d as u8)
}

/// Décodage `%xx` des URL de fichiers (espaces et accents dans les noms).
fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(h), Some(l)) = (hex(bytes[i + 1]), hex(bytes[i + 2])) {
                out.push(h << 4 | l);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Fichiers de cours parmi les arguments (le premier, le programme lui-même, est ignoré),
/// existants, sans doublon, dans l'ordre reçu.
pub fn lesson_paths<I, S>(args: I, cwd: &Path) -> Vec<PathBuf>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let mut seen = HashSet::new();
    args.into_iter()
        .skip(1)
        .filter_map(|a| to_path(a.as_ref(), cwd))
        .filter(|p| is_lesson_file(p) && p.is_file())
        .filter(|p| seen.insert(p.clone()))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn tmp() -> PathBuf {
        let d = std::env::temp_dir().join(format!("studio-tableau-test-{}", std::process::id()));
        fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn reconnait_les_extensions_de_cours() {
        assert!(is_lesson_file(Path::new("a/cours.tableau.md")));
        assert!(is_lesson_file(Path::new("COURS.MD")));
        assert!(is_lesson_file(Path::new("x.tableau.zip")));
        assert!(!is_lesson_file(Path::new("photo.png")));
        assert!(!is_lesson_file(Path::new("sans-extension")));
    }

    #[test]
    fn garde_les_fichiers_existants_sans_doublon() {
        let d = tmp();
        let md = d.join("suites.tableau.md");
        fs::write(&md, "titre: x").unwrap();
        let png = d.join("image.png");
        fs::write(&png, "x").unwrap();
        let args = [
            "studio-tableau",
            "--flag",
            md.to_str().unwrap(),
            "suites.tableau.md",
            png.to_str().unwrap(),
            "absent.md",
        ];
        assert_eq!(lesson_paths(args, &d), vec![md.clone()]);
    }

    #[test]
    fn accepte_les_url_de_fichiers() {
        let d = tmp();
        let md = d.join("cours accentué é.md");
        fs::write(&md, "titre: x").unwrap();
        let url = format!(
            "file://{}",
            md.to_str()
                .unwrap()
                .replace(' ', "%20")
                .replace('é', "%C3%A9")
        );
        assert_eq!(lesson_paths(["app".to_string(), url], &d), vec![md]);
        assert!(lesson_paths(["app", "https://exemple.fr/a.md"], &d).is_empty());
    }

    #[test]
    fn decode_les_pourcentages_invalides_sans_paniquer() {
        assert_eq!(percent_decode("a%2"), "a%2");
        assert_eq!(percent_decode("a%zzb"), "a%zzb");
        assert_eq!(percent_decode("%41"), "A");
        assert_eq!(percent_decode("%é9"), "%é9");
    }
}
