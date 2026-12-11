# Vérification sur un vrai iPad

La CI teste WebKit avec le format de l'iPad, mais ni l'Apple Pencil, ni le clavier virtuel, ni l'écran ProMotion ne s'émulent. Avant chaque version, sur un iPad à jour (Safari et application installée sur l'écran d'accueil) :

## Installation et hors ligne

- [ ] Safari → Partager → « Sur l'écran d'accueil » ; l'application s'ouvre en plein écran, sans barre d'adresse.
- [ ] Mode avion, puis ouverture de l'application : le dernier cours s'affiche en moins d'une demi-seconde.
- [ ] Un cours importé et ses annotations sont toujours là après avoir fermé l'application depuis le sélecteur d'apps.

## Écriture

- [ ] Espace (clavier externe) et le bouton principal font avancer l'écriture ; l'animation reste fluide (120 i/s sur iPad Pro).
- [ ] Mode caméra (`M`) : seule la pastille reste visible ; l'enregistrement d'écran d'iPadOS filme le tableau sans l'interface.

## Apple Pencil

- [ ] Le trait suit la pointe sans retard visible (filmer au ralenti à 240 i/s : au plus une image d'écart).
- [ ] La pression change l'épaisseur ; la paume posée sur l'écran ne dessine pas ; le doigt fait défiler.
- [ ] Gomme, flèche, cercle, cadre, surligneur, laser ; annuler / rétablir.
- [ ] Brouillon (`B`) : écrire au Pencil et au clavier ; le texte reste après rechargement.

## Éditeur

- [ ] Clavier virtuel : taper plusieurs lignes, la touche Entrée crée bien une ligne ; les suggestions apparaissent après `:::` et se choisissent au doigt.
- [ ] Une erreur de formule est soulignée à la bonne ligne ; l'aperçu suit le curseur.

## Partage

- [ ] « Imprimer la fiche » → « Enregistrer au format PDF » : toutes les étapes, fond blanc, aucune étape coupée.
- [ ] La correction élève (.html) s'ouvre depuis Fichiers ; les étapes se déplient ; ℝ et les fractions s'affichent bien.
- [ ] Un `.tableau.zip` créé sur l'ordinateur s'ouvre sur l'iPad avec ses annotations.
