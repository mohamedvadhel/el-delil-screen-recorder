# Studio Tableau — application de bureau

L'application de bureau (Windows, macOS, Linux) est la même application que la version web :
tout le code de `src/` est partagé. [Tauri 2](https://tauri.app) l'enveloppe dans une fenêtre
native et ajoute ce que le navigateur ne sait pas faire.

| Ce que le bureau ajoute     | Comment                                                                                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Vrais fichiers              | **Fichier › Ouvrir** (Ctrl+O) et **Enregistrer sous** (Ctrl+S) ouvrent les boîtes de dialogue du système.                                      |
| Double-clic sur un cours    | Les fichiers `.md` (dont `.tableau.md`) s'ouvrent dans Studio Tableau ; si l'application tourne déjà, le cours s'ouvre dans la même fenêtre. |
| Vidéos sur le disque        | Les enregistrements sont écrits au fil de l'eau dans **Vidéos › Studio Tableau**, à côté de leurs chapitres (`.chapitres.txt`).              |
| Fenêtre présentateur        | **Vidéo › Fenêtre présentateur** (Ctrl+Maj+P) : une vraie fenêtre, placée sur le second écran s'il y en a un.                                 |
| Menu natif                  | Fichier, Affichage, Lecture, Vidéo, Aide ; plein écran par F11.                                                                                |
| Fenêtres mémorisées         | Taille et position de chaque fenêtre sont retrouvées au lancement suivant.                                                                     |

Les cours, annotations et réglages restent, comme dans la version web, dans le stockage local de
l'application (IndexedDB) ; rien ne part sur Internet.

## Essai rapide sur PC

Dans **Fichier → Ouvrir** (Ctrl+O), sélectionner [Six expériences pour essayer Studio](../lessons/essai-studio.tableau.md). Sélectionner une étape dans le plan puis appuyer sur **F** pour afficher son contenu complet. Survoler le schéma pour faire apparaître les commandes. **J** lance et suspend l’animation, **U** règle le ralenti et **0** revient au départ.

Pour comparer deux essais, passer à la deuxième étape et choisir **Repère**. À 0,5 Hz, vérifier 0,50 s et 0,63 V. Régler f à 1 Hz et cliquer de nouveau sur **Repère** pour obtenir 0,25 s et 1,26 V.

## Installer

Les installateurs sont joints aux versions GitHub du dépôt (onglet **Releases**) :

- **Windows** : `Studio Tableau_x.y.z_x64-setup.exe` (installation pour l'utilisateur, sans droits
  administrateur) ou `.msi`.
- **macOS** : `Studio Tableau_x.y.z_universal.dmg` (Mac Intel et Apple Silicon, macOS 11 ou plus).
- **Linux** : `.AppImage` (toutes distributions), `.deb` (Debian, Ubuntu) ou `.rpm` (Fedora).

Tant que les installateurs ne sont pas signés (voir plus bas), le système avertit au premier
lancement : sur Windows, « Informations complémentaires › Exécuter quand même » ; sur macOS, clic
droit sur l'application › **Ouvrir**, une seule fois.

## Enregistrer une vidéo

Le bouton **Enregistrer** demande au système quelle fenêtre capturer : choisir la fenêtre
**Studio Tableau**. La vidéo (MP4 H.264, ou WebM si le système n'a pas d'encodeur H.264) s'écrit
directement dans **Vidéos › Studio Tableau** ; **Mes vidéos › Afficher dans le dossier** la montre
dans l'explorateur, prête à monter ou à mettre en ligne (YouTube accepte MP4 et WebM).

- **macOS** : au premier enregistrement, autoriser Studio Tableau dans Réglages Système ›
  Confidentialité › Enregistrement de l'écran (et Micro, pour la voix).
- **Linux** : la capture dépend de WebKitGTK et du portail du bureau (PipeWire) ; elle n'est pas
  garantie sur toutes les distributions. À défaut, OBS ou l'enregistreur du bureau font l'affaire.
- Si le système refuse la capture, l'application le dit et propose l'enregistreur du système
  (Windows + Alt + R, Cmd + Maj + 5, OBS) ; le mode caméra (M) cache l'interface.

## Développer

Prérequis : Node.js 22, [Rust](https://rustup.rs) 1.80 ou plus (la CI utilise 1.97), et les
bibliothèques du système listées par Tauri
([prérequis](https://tauri.app/start/prerequisites/)) ; sur Debian/Ubuntu :

```bash
sudo apt install libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev libssl-dev
```

| Commande                                                | Rôle                                                                           |
| ------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `npm run tauri dev`                                     | application avec rechargement à chaud (Vite en mode `desktop`)                |
| `npm run tauri build`                                   | installateurs de la plate-forme courante, dans `src-tauri/target/release/bundle` |
| `npx tauri build --debug --no-bundle`                   | application de test, interface embarquée (utilisée par les tests de bout en bout) |
| `cargo test --manifest-path src-tauri/Cargo.toml`       | tests Rust (noms de fichiers, écriture des vidéos, menu)                       |
| `xvfb-run node tests/desktop/e2e.mjs`                   | tests de bout en bout de l'application (Linux : `tauri-driver`, `webkit2gtk-driver`) |

Les tests de bout en bout pilotent la vraie application par WebDriver : démarrage, liaison avec
Rust, ouverture d'un cours passé en argument, écriture d'une vidéo sur le disque et sa présence
dans « Mes vidéos », fenêtre présentateur reliée au tableau et privée de toute commande. Ils
tournent en CI à chaque PR (job « App de bureau »). Pour les lancer en local :
`cargo install tauri-driver --locked`.

### Organisation

```
src/platform/      index.ts : DESKTOP (constante de build) et chargement à la demande
                   desktop.ts : boîtes de dialogue, fichiers reçus, menu, fenêtre présentateur
                   videos.ts : vidéos sur le disque (commandes Rust)
                   menu.ts : identifiants des commandes du menu (mêmes que menu.rs)
src-tauri/         coque Rust
  src/lib.rs       démarrage, instance unique, fichiers reçus au lancement
  src/menu.rs      menu natif
  src/files.rs     arguments de la ligne de commande → cours à ouvrir (pur, testé)
  src/videos.rs    écriture des vidéos dans Vidéos/Studio Tableau (noms vérifiés, testé)
  capabilities/    droits de chaque fenêtre
  tauri.conf.json  fenêtre, CSP, installateurs, association de fichiers
```

`vite build --mode desktop` (dossier `dist-desktop/`) fixe `DESKTOP` à `true` ; dans la version
web, tout le code du bureau disparaît du paquet (vérifié par `npm run size`). La version bureau
n'a ni service worker ni balise CSP : c'est Tauri qui envoie la CSP.

## Sécurité

- **CSP** : la version de bureau ajoute uniquement l’IPC de Tauri et le WebSocket local du Compagnon
  (`ws://127.0.0.1:4174/compagnon`). Le test `tests/unit/desktop.test.ts` vérifie ces exceptions.
  Prototypes figés (`freezePrototype`), pas d’API Tauri globale.
- **Droits minimaux** (`capabilities/`) : la fenêtre principale lit et écrit seulement les
  fichiers choisis dans une boîte de dialogue ou reçus au lancement. Pas de shell, pas de lecture
  de dossiers. Les vidéos passent par des commandes de l'application qui ne reçoivent que des
  **noms** de fichiers (vérifiés : pas de dossier, `.mp4` ou `.webm`) et n'écrivent que dans
  Vidéos/Studio Tableau. La fenêtre présentateur n'a accès à aucune commande (testé).
- **Octets bruts** : les morceaux de vidéo traversent l'IPC en binaire, sans JSON.
- Dépendances Rust et npm à versions exactes ; `Cargo.lock` est versionné.

## Publier une version

1. Monter la version dans `package.json` et `src-tauri/Cargo.toml` (identiques : vérifié par les
   tests), fusionner.
2. Créer l'étiquette : `git tag v0.2.0 && git push origin v0.2.0`.
3. Le workflow « Installateurs de bureau » construit Windows, macOS (universel) et Linux et crée
   une version GitHub **en brouillon** avec les fichiers : la relire puis la publier.

Le workflow se lance aussi à la main (onglet Actions) : les installateurs sont alors des artefacts
du workflow, sans version publiée.

### Prochaines étapes (demandent des comptes ou des clés)

- **Signature** : certificat Apple Developer (99 $/an, notarisation) et certificat de signature
  de code Windows, à ranger dans les secrets du dépôt (`APPLE_CERTIFICATE`, `APPLE_ID`…,
  `WINDOWS_CERTIFICATE`) ; les avertissements au premier lancement disparaissent.
- **Mises à jour automatiques** : plugin `updater` de Tauri, avec une paire de clés
  (`npx tauri signer generate`) dont la clé privée va dans le secret `TAURI_SIGNING_PRIVATE_KEY`
  et la clé publique dans `tauri.conf.json` ; le workflow publie alors `latest.json`.
- **Conversion ffmpeg** : écartée pour l'instant. Les vidéos sortent déjà en MP4 H.264 (ou WebM,
  accepté par YouTube) ; embarquer ffmpeg ajouterait ~80 Mo et des contraintes de licence.
