# Écrire depuis un Samsung ou un iPad

## Première installation

1. Sur Windows x64, extraire **tout** le ZIP du kit dans un dossier. Sauvegarder ses cours puis installer la version d’essai de Studio Tableau avec le fichier **setup.exe** du dossier. L’installateur de test est non signé.
2. Installer [Tailscale](https://tailscale.com/download) sur le PC et sur le téléphone ou l’iPad. Connecter les deux avec le même compte privé et accepter la connexion VPN sur le mobile.
3. Sur le PC, double-cliquer sur **Compagnon-Windows.cmd** dans le dossier extrait. Si Tailscale demande d’activer Serve et HTTPS, suivre le lien de confirmation. Attendre que le service HTTPS soit disponible et garder la console ouverte. Le réseau doit avoir MagicDNS activé.

Le kit inclut le moteur Node.js. Pour un démarrage depuis le ZIP du code source, installer aussi Node.js 22 LTS sur le PC avant de lancer le fichier .cmd. Le premier lancement télécharge les dépendances et construit Studio Web.

## Dans Studio

1. Ouvrir Studio Tableau. Avec **Ctrl+O**, choisir **lessons/essai-studio.tableau.md** dans le nouveau dossier. Utiliser **Espace** pour avancer puis **F** pour terminer l’affichage de l’étape.
2. Passer en plein écran avec **F11**. Avant de filmer, ouvrir **Partager → Connecter une tablette**, même sur téléphone. Autoriser l’accès au réseau local si Windows le demande.
3. Scanner le QR avec l’appareil photo du Samsung ou de l’iPad. Ouvrir le lien dans Chrome sur Android ou Safari sur iPad. Si le scan échoue, ouvrir le lien temporaire complet sur le mobile. Ne jamais diffuser ce lien.
4. Comparer les six chiffres sur les deux écrans. S’ils correspondent, cliquer sur **Autoriser et partager Studio** sur le PC. Choisir uniquement la **fenêtre Studio Tableau**. Un motif coloré apparaît brièvement pour vérifier la fenêtre. Fermer la boîte de dialogue si elle reste ouverte et conserver le plein écran.
5. Tourner le téléphone en paysage. Dans **Tableau**, activer **Doigt** pour écrire avec le doigt. Avec un Apple Pencil ou un S Pen compatible, laisser **Doigt** désactivé. Sur le PC, presser **D** pour le stylo. Écrire dans l’image du cours sur le mobile. Le trait doit apparaître sur le PC.
6. Sur le PC, essayer **Ctrl+Z** pour annuler le trait sur les deux écrans, puis **H** pour surligner. Sur le mobile, ouvrir **Présentateur** pour avancer dans le cours ou piloter la simulation, puis revenir à **Tableau**. Lancer l’enregistrement sur le PC après cet essai.
7. À la fin, choisir **Quitter** sur le mobile puis **Ctrl+C** dans la console du Compagnon.

## Si le QR ou la capture Windows échoue

Dans Edge ou Chrome sur le PC, ouvrir l’adresse HTTPS se terminant par **:8443** affichée dans la console. Charger le cours depuis le dossier extrait et refaire l’association depuis **Partager → Connecter une tablette**. Cliquer sur **Autoriser et partager cet onglet** et choisir uniquement l’onglet Studio en cours. Les sauvegardes locales du navigateur et de l’application Windows sont séparées.

Si le téléphone ne charge rien, vérifier la connexion Tailscale des deux appareils, la confirmation de Serve et les droits du réseau privé sur le port 8443. Garder la page mobile au premier plan.

## Confidentialité

Utiliser son réseau Tailscale de confiance avec Serve, sans Funnel. L’adresse HTTPS est privée mais le nom DNS du PC peut apparaître dans les journaux publics de certificats. L’appareil associé reçoit l’image de Studio et les notes du présentateur. Réserver cette liaison au professeur. Le microphone se règle sur le PC.

## Repères visuels

Dans Studio Web sur PC, la première entrée du menu **Partager** permet aussi d’associer un téléphone.

![Menu de partage sur le PC](captures/pc-liaison.png)

Sur cet écran tactile simulé en paysage, **Doigt** et **Stylo** sont sélectionnés en bas à gauche. Balayer la barre du bas horizontalement pour voir les autres commandes. Pour essayer la première expérience, choisir **Manipuler** puis **Centrer la simulation**. Faire glisser la poignée du cercle pour modifier l’angle du champ et observer la force de Laplace.

![Téléphone en paysage et simulation de Laplace](captures/telephone.png)
