# Simulations pédagogiques et enregistrement

La priorité actuelle est la vidéo du professeur. L’élève suit la démonstration dans l’enregistrement. La reprise interactive dans l’application mobile El-Delil constitue une étape ultérieure.

Voir les captures de Studio pour la [force de Laplace à 90°](captures/laplace.png) et la [tension de l’alternateur à 1 Hz](captures/alternateur.png).

## Vérifier les commandes dans un cours

Ouvrir [les six expériences](../lessons/essai-studio.tableau.md) avec **Ctrl+O**. Choisir la première étape, appuyer sur **F**, puis faire de même avec la deuxième. Faire défiler le tableau et survoler la première expérience. Sur écran tactile sans survol, les commandes restent visibles. Choisir **Champ perpendiculaire** sans changer d’étape dans le plan. La première expérience affiche 120 mN et le présentateur reste sur l’alternateur.

![Les commandes de Laplace restent accessibles au-dessus de l’étape de l’alternateur](captures/etapes.png)

## Quatre essais dans la fenêtre Simulations

Ouvrir **Éditer → Simulations** et rechercher le titre indiqué. Les réglages de l’aperçu sont repris au moment d’insérer la simulation. Pour changer les conditions initiales par glissement, revenir au début de l’animation.

| Modèle et capture | Manipulation | Résultat attendu |
| --- | --- | --- |
| [Mouvement parabolique](captures/catalogue-sommet.png) | Tirer la pointe de la vitesse pour modifier l’angle, puis choisir **Sommet**. | La vitesse verticale est nulle en S. Les pointillés donnent les projections du sommet. |
| [Dosage de HCl par NaOH](captures/catalogue-dosage.png) | Choisir **Équivalence** avec les réglages initiaux. | À 20 mL de base versée, le pH est égal à 7. Les graduations de la burette sont schématiques. |
| [Cycle du ventricule gauche](captures/catalogue-coeur.png) | Suivre au ralenti les ouvertures des valves entre l’oreillette gauche (OG), le ventricule gauche (VG) et l’aorte. | Le volume diminue pendant l’éjection, vite au début. Le remplissage est surtout précoce, puis l’oreillette apporte le dernier quart. La paroi garde le même volume de muscle et s’épaissit quand la cavité se vide. Le dessin représente uniquement le cœur gauche. |
| [Rotation de centre O](captures/catalogue-rotation.png) | Choisir **Quart de tour** avec A de coordonnées (2, 1). | Le point A′ a pour coordonnées (−1, 2). La distance à O est conservée. |

## Point de départ pour préparer un cours

| Besoin | Disponible dans Studio | À vérifier ou à compléter |
| --- | --- | --- |
| Choisir une expérience | 56 modèles dans **Éditer → Simulations**. Voir le [catalogue avec les paramètres](FORMAT.md#animation-pilotée). | Rapprocher chaque chapitre du programme mauritanien d’une expérience ou signaler le manque. |
| Montrer une variation | Lecture pas à pas, curseurs, courbes et gestes selon le modèle. [Plans inclinés](../lessons/plans-inclines.tableau.md), [cinématique](../lessons/cinematique.tableau.md). | Vérifier sur les vidéos que l’élève voit le geste, la grandeur qui change et la conclusion. |
| Construire sans formule | [Atelier 3D](FORMAT.md#atelier-visuel-3d) avec distances, angles, aires de triangle, volumes de tétraèdre, projections et intersections. | Les sections d’un solide par un plan restent accessibles par les modèles dédiés et les formules. |
| Adapter un cas proposé par l’IA | [Consignes de génération](PROMPT-IA.md), paramètres et blocs libres [2D](../lessons/libre.tableau.md) et [3D](../lessons/calculs-3d.tableau.md). | Essayer des énoncés réels. Vérifier les unités, le domaine des formules et au moins un résultat connu avant de filmer. Relever les constructions manquantes. |
| Piloter au stylet | [Compagnon](COMPAGNON.md) dans Studio Web avec un serveur HTTPS. | Valider sur [iPad réel](TESTS-IPAD.md), puis intégrer la liaison dans Studio de bureau. |
| Réutiliser une expérience | Export et import JSON dans Studio, version 1 pour les modèles du catalogue et version 2 pour les formules. | Développer le lecteur côté mobile et vérifier que les deux applications reproduisent les mêmes valeurs et le même cadrage. |

## Prochaine vérification du programme

Voir le [relevé de mathématiques par niveau et série](MATHS-MAURITANIE.md), les [cinq modèles de 7e](../lessons/maths-7e.tableau.md) et les [huit expériences à filmer](../lessons/maths-mauritanie.tableau.md). Les programmes de physique-chimie et de sciences naturelles doivent encore être vérifiés auprès de sources disciplinaires.

Pour chaque classe et série, relever le chapitre, la référence du programme officiel, l’objectif demandé, l’expérience existante, l’action du professeur et le résultat attendu. Classer ensuite la couverture en complète, partielle ou absente. Les exemples suivants illustrent des limites déjà identifiables dans les modèles. La conformité au programme reste à établir.

- **Physique** — comparer le glissement avec frottement sur un plan et le [plan avec ressort](../lessons/plans-inclines.tableau.md), actuellement idéal sans frottement.
- **Chimie** — le [dosage](../lessons/chimie.tableau.md) utilise HCl et NaOH ; le [dosage d’un acide faible](../lessons/svt-chimie.tableau.md) couvre tout couple de pKa 2 à 10. Vérifier les autres couples demandés avant de généraliser le modèle.
- **Mathématiques** — la [tangente](../lessons/mathematiques.tableau.md) du catalogue utilise un polynôme. Les [situations classiques](../lessons/maths-classiques.tableau.md) couvrent Thalès, Pythagore, Al-Kashi, l’angle inscrit, le cercle trigonométrique, la planche de Galton et π par Monte-Carlo. Tester les autres familles de fonctions avec les formules libres.
- **Sciences naturelles** — le [croisement](../lessons/svt.tableau.md) traite un seul locus. Distinguer les exercices couverts de ceux qui exigent plusieurs caractères.

## Séance de contrôle avant enregistrement

1. Ouvrir [Trois figures à manipuler](../lessons/atelier-3d.tableau.md), étape 2. Choisir **Modifier la figure** et sélectionner D.
2. Passer sa coordonnée z de 4 à 2. L’aire reste égale à 15 u², la hauteur passe de 4 à 2 u et le volume de 20 à 10 u³. Vérifier que tourner la vue conserve ces valeurs.
3. Filmer en **Vue seule**, puis revenir dans **Modifier** et enregistrer sur le PC. Rouvrir le cours et vérifier la mesure. Refaire la manipulation au stylet sur la tablette connectée.
4. Exporter la simulation, la réimporter dans Studio et comparer les valeurs. Conserver cet exemple comme test de référence pour le futur lecteur mobile.

## Physique-chimie et sciences naturelles à filmer

Les liens ci-dessous mènent à des séances de démonstration. Les classes et séries restent à rattacher aux programmes officiels de ces matières. Le test `tests/unit/programme.test.ts` vérifie que chacun des 79 modèles, mathématiques comprises, apparaît au moins une fois dans les cours d’exemple.

| Séance | Expériences | Geste et observation à filmer |
| --- | --- | --- |
| [Cas classiques de dynamique](../lessons/mecanique-classique.tableau.md) | Machine d’Atwood, angle de glissement, solide sur une demi-sphère, deux masses et un ressort, travail et énergie cinétique | Arrêter au décollage et lire cos θ. Comparer ΔEc à la somme des travaux. |
| [Électromagnétisme classique](../lessons/electromagnetisme-classique.tableau.md) | Force de Lorentz, électrons de vitesses différentes, cyclotron, champ d’un solénoïde, aimant traversant une bobine | Lire R₁, R₂, R₃ et vérifier que le demi-tour dure T/2 pour les trois. Repérer la face nord de la bobine quand l’aimant approche puis s’éloigne. |
| [Optique et satellites](../lessons/optique-astronomie.tableau.md) | Réfraction et réflexion totale, image par une lentille convergente, satellite et lois de Kepler | Arrêter à l’angle limite et lire n₁ sin i₁. Comparer les aires balayées près du périgée et de l’apogée. |
| [Osmose, photosynthèse et acide faible](../lessons/svt-chimie.tableau.md) | Plasmolyse d’une cellule végétale, dioxygène selon la lumière, dosage d’un acide faible par la soude | Lire le volume d’équilibre de la cellule. Repérer le point de compensation. Lire pH = pKa à la demi-équivalence. |
| [Situations classiques de géométrie et de probabilités](../lessons/maths-classiques.tableau.md) | Thalès, preuve de Pythagore, Al-Kashi, angle inscrit, cercle trigonométrique, planche de Galton, π par Monte-Carlo | Vérifier AM/AB = AN/AC. Voir l’aire libre rester égale à c². Lire AMB = AOB/2 sur le grand arc. Comparer l’histogramme à la courbe de Gauss. |
| [Cinématique](../lessons/cinematique.tableau.md) | MRU, MRUV, MCU, chute libre et trajectoire parabolique | Arrêter la balle au sommet et distinguer les composantes de sa vitesse. |
| [Plans inclinés](../lessons/plans-inclines.tableau.md) | Plan simple, poulie et ressort | Modifier la pente et comparer deux essais. Le modèle avec ressort néglige le frottement. |
| [Forces et énergie](../lessons/forces-energie.tableau.md) | Trois forces, levier, poussée d’Archimède et énergie sur un plan | Immerger le cube et repérer le plateau de poussée. La descente est imposée. |
| [Le temps en physique](../lessons/temps-physique.tableau.md) | Ressort, pendule simple, chute avec résistance, charge RC, onde, radioactivité | Doubler R puis retrouver la tension de 3,79 V. Comparer ensuite le retard d’une onde à sa période. |
| [Physique avancée](../lessons/physique-avancee.tableau.md) | Force de Laplace, rails, oscillations libres et forcées, résonances mécanique et électrique, interférences | Masquer la force puis inverser I et B séparément. Comparer les effets de l’amortissement mécanique et de la résistance sur les pics de résonance. |
| [Induction](../lessons/induction.tableau.md) | Flux, loi de Faraday, freinage, bobine en rotation et alternateur | Arrêter la barre puis inverser sa vitesse. À l’étape 5, doubler la fréquence et utiliser **Repère** pour retrouver le premier maximum de tension. |
| [Circuits RL, LC et RLC](../lessons/circuits-transitoires.tableau.md) | Établissement et décroissance du courant, échange et dissipation d’énergie | Doubler l’inductance dans le circuit RL. Comparer ensuite les oscillations à 0 et 2 Ω. |
| [Électricité](../lessons/electricite.tableau.md) | Électron dans un champ électrique ou magnétique, résistances en série ou en dérivation | Inverser le champ et suivre la déviation. Les circuits utilisent des sources idéales. |
| [Atome et solutions](../lessons/chimie.tableau.md) | Hydrogène, liaison H₂, cinétique du premier ordre, dilution, dosage | Rejoindre l’équivalence puis faire varier la concentration. La neutralité à l’équivalence dépend ici du couple acide fort et base forte. |
| [Acides faibles](../lessons/acides-faibles.tableau.md) | Dilution, prédominance et demi-équivalence | Changer le pKa et retrouver 50 % de base conjuguée. Doubler la concentration du titrant et comparer les temps de demi-équivalence. |
| [Espace](../lessons/espace.tableau.md) | Méthane et trajectoire hélicoïdale d’un électron, aux étapes 2 et 3 | Tourner la molécule. Distinguer les angles mesurés des angles apparents de la projection. |
| [Sciences naturelles](../lessons/svt.tableau.md) | Mitose, méiose, croisement à un locus, axone, cycle cardiaque | Comparer l’ADN par cellule à la fin des divisions. La représentation utilise une seule paire d’homologues et omet les enjambements. |
