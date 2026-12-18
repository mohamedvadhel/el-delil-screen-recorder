# Écrire sur le PC depuis un Samsung ou un iPad

## Installation unique sur Windows x64

1. Extraire le ZIP et sauvegarder ses cours. Installer **Studio Tableau_0.1.0_x64-setup.exe**. Cet installateur de test est non signé.
2. Relier le PC et le téléphone au même Wi-Fi privé de confiance. Aucun compte, aucune application à installer sur le mobile. Le serveur est intégré à Studio. Fermer l’ancien lanceur Compagnon s’il tourne encore.
3. Dans Studio, choisir **Fichier → Ouvrir** (Ctrl+O) puis **lessons/essai-studio.tableau.md**. Dans le plan, choisir **Force de Laplace** et taper **F** pour afficher toute l’étape.

## Relier le téléphone

1. Garder Studio visible. Avant de filmer, ouvrir **Partager → Connecter un appareil**. Si Windows demande un accès au réseau pour Studio ou Node.js, l’autoriser uniquement sur les réseaux privés.
2. Scanner le QR code avec l’appareil photo. Ouvrir le lien dans Chrome sur Samsung ou Safari sur iPad. Il expire après deux minutes. Vérifier les six chiffres des deux écrans.
3. S’ils correspondent, cliquer sur **Autoriser et partager Studio**. Le tableau apparaît sur le mobile sans sélecteur de fenêtre. Le plein écran est facultatif.
4. Tourner le téléphone en paysage. Dans **Tableau**, choisir **Stylo** en bas. **Doigt** est activé au départ. Si le cours est encore vide, choisir **Commencer le cours** ou **Ouvrir une page blanche**.
5. Écrire dans la zone du tableau. Le compteur **✓** indique le nombre de tracés confirmés sur le PC. Choisir **Surligneur** et tracer sous une phrase. Essayer **Ctrl+Z** sur le PC ou **••• → Annuler** sur le mobile.
6. Sur le mobile, essayer **Manipuler → Centrer la simulation** puis déplacer la poignée du cercle pour modifier l’angle du champ. Faire défiler la barre du bas horizontalement pour voir les autres commandes. **Présentateur** permet de piloter l’animation et les étapes.
7. Lancer l’enregistrement sur le PC après l’essai. À la fin, choisir **Quitter** sur le téléphone ou **Partager → Gérer la tablette → Déconnecter la tablette** sur le PC.

## Poser la main pour écrire

- **Stylet universel ou doigt** — Choisir **Repose-main** avant de poser la paume. Les outils passent en haut. Poser la main sous les pointillés et écrire au-dessus. Des appuis successifs réservent 25 %, 40 %, puis 55 % de la hauteur visible. La bande reste sur le mobile, hors de la vidéo. Un contact commencé dans la bande reste ignoré jusqu’au relâchement.
- **Apple Pencil, S Pen ou autre stylet reconnu** — Choisir **Stylet seul** avant de poser la main. Ce mode s’active aussi automatiquement au premier trait reconnu. Les contacts tactiles sur le tableau sont ignorés, même entre deux lettres.
- Dans ces deux modes, utiliser **+** et **−** pour zoomer. Choisir **Doigt** pour retrouver le pincement et toute la surface tactile.
- Les contacts très larges sont filtrés si le navigateur fournit leur taille. Un stylet universel et la paume peuvent être signalés comme deux doigts identiques. Dans ce cas, garder la paume dans la bande dès le premier contact.

![Repose-main à 25 % sur un iPad simulé, avec la zone réservée sous la ligne verte](captures/repose-main.png)

## Agrandir ou déplacer le tableau

- Écarter deux doigts ou toucher **+** pour agrandir sur le téléphone ou la tablette. Pincer ou toucher **−** pour réduire. Le grossissement va de 100 à 500 %. Faire glisser deux doigts pour déplacer la vue agrandie. Toucher le pourcentage pour revenir à 100 %.
- Le cadrage mobile reste privé. Pour agrandir aussi sur le PC et dans la vidéo, utiliser **••• → Loupe PC** dans le cours. Toucher à nouveau pour revenir à la taille normale.
- **•••** déplie les outils du bas, notamment **Flèche**, **Cercle**, **Cadre**, les couleurs, la largeur du trait, la page blanche et l’historique. Les menus généraux de Windows restent sur le PC.

## Si le téléphone ne charge pas la page

Vérifier que les appareils peuvent communiquer entre eux. Éviter les réseaux invités, les VPN et les Wi-Fi publics. S’il y a plusieurs cartes réseau, changer **Réseau du PC** au-dessus du QR et scanner de nouveau. Le téléphone doit ouvrir l’adresse HTTP locale exacte, port 4174 compris. Ne jamais ouvrir ce port sur Internet.

Si la capture échoue, garder la même page sur le téléphone et cliquer de nouveau sur **Autoriser et partager Studio** avant expiration. Si nécessaire, choisir **Essayer dans Edge ou Chrome**. Garder Studio ouvert, ouvrir **http://127.0.0.1:4174** sur le PC dans les deux minutes, charger le cours dans le navigateur et choisir **Partager → Connecter une tablette**. Scanner le nouveau QR, comparer les chiffres puis cliquer sur **Autoriser et partager cet onglet** et sélectionner uniquement l’onglet Studio. Les sauvegardes locales du navigateur et de l’application Windows sont séparées.

## Confidentialité

Le QR est privé. L’invitation et le relais local utilisent HTTP et WebSocket sans chiffrement. La confirmation des chiffres ne protège pas contre l’interception du trafic sur un réseau hostile. Utiliser un réseau personnel de confiance. L’appareil associé reçoit le tableau, les notes du professeur et les commandes. Le micro reste sur le PC. Fermer Studio pour arrêter le service.

## Repères visuels

Dans le menu **Partager** sur Windows, choisir la première ligne.

![Menu de Studio en mode bureau, testé dans Chromium](captures/pc-wifi.png)

Sur le téléphone en paysage, la barre commence désormais par **Doigt**, **Repose-main** et **Stylet seul**. Les captures ci-dessous précèdent cet ajout.

![Écran de téléphone simulé avec la force de Laplace](captures/telephone.png)

Le bouton **•••** à droite de la barre permet de déplier les commandes. Le compteur **✓ 0** sur cette capture indique que le PC n’a encore enregistré aucun tracé.

![Palette dépliée sur un écran de téléphone simulé](captures/telephone-outils.png)

Dans cet essai WebKit au format iPad, le zoom est à **140 %** et le PC a confirmé deux tracés, un point de stylo et un trait au surligneur.

![Essai sur la force de Laplace avec le surligneur sélectionné](captures/ipad-zoom.png)
