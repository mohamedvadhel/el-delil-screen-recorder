# Simulations pédagogiques et enregistrement

La priorité actuelle est la vidéo du professeur. L’élève suit la démonstration dans l’enregistrement. La reprise interactive dans l’application mobile El-Delil constitue une étape ultérieure.

## Point de départ pour préparer un cours

| Besoin | Disponible dans Studio | À vérifier ou à compléter |
| --- | --- | --- |
| Choisir une expérience | 45 modèles dans **Éditer → Simulations**. Voir le [catalogue avec les paramètres](FORMAT.md#animation-pilotée). | Rapprocher chaque chapitre du programme mauritanien d’une expérience ou signaler le manque. |
| Montrer une variation | Lecture pas à pas, curseurs, courbes et gestes selon le modèle. [Plans inclinés](../lessons/plans-inclines.tableau.md), [cinématique](../lessons/cinematique.tableau.md). | Vérifier sur les vidéos que l’élève voit le geste, la grandeur qui change et la conclusion. |
| Construire sans formule | [Atelier 3D](FORMAT.md#atelier-visuel-3d) avec distances, angles, aires de triangle, volumes de tétraèdre, projections et intersections. | Les sections d’un solide par un plan restent accessibles par les modèles dédiés et les formules. |
| Adapter un cas proposé par l’IA | [Consignes de génération](PROMPT-IA.md), paramètres et blocs libres [2D](../lessons/libre.tableau.md) et [3D](../lessons/calculs-3d.tableau.md). | Essayer des énoncés réels. Vérifier les unités, le domaine des formules et au moins un résultat connu avant de filmer. Relever les constructions manquantes. |
| Piloter au stylet | [Compagnon](COMPAGNON.md) dans Studio Web avec un serveur HTTPS. | Valider sur [iPad réel](TESTS-IPAD.md), puis intégrer la liaison dans Studio de bureau. |
| Réutiliser une expérience | Export et import JSON dans Studio, version 1 pour les modèles du catalogue et version 2 pour les formules. | Développer le lecteur côté mobile et vérifier que les deux applications reproduisent les mêmes valeurs et le même cadrage. |

## Prochaine vérification du programme

Pour chaque classe et série, relever le chapitre, la référence du programme officiel, l’objectif demandé, l’expérience existante, l’action du professeur et le résultat attendu. Classer ensuite la couverture en complète, partielle ou absente. Les exemples suivants illustrent des limites déjà identifiables dans les modèles. La conformité au programme reste à établir.

- **Physique** — comparer le glissement avec frottement sur un plan et le [plan avec ressort](../lessons/plans-inclines.tableau.md), actuellement idéal sans frottement.
- **Chimie** — le [dosage](../lessons/chimie.tableau.md) utilise HCl et NaOH. Vérifier les autres couples demandés avant de généraliser le modèle.
- **Mathématiques** — la [tangente](../lessons/mathematiques.tableau.md) du catalogue utilise un polynôme. Tester les autres familles de fonctions avec les formules libres.
- **Sciences naturelles** — le [croisement](../lessons/svt.tableau.md) traite un seul locus. Distinguer les exercices couverts de ceux qui exigent plusieurs caractères.

## Séance de contrôle avant enregistrement

1. Ouvrir [Trois figures à manipuler](../lessons/atelier-3d.tableau.md), étape 2. Choisir **Modifier la figure** et sélectionner D.
2. Passer sa coordonnée z de 4 à 2. L’aire reste égale à 15 u², la hauteur passe de 4 à 2 u et le volume de 20 à 10 u³. Vérifier que tourner la vue conserve ces valeurs.
3. Filmer en **Vue seule**, puis revenir dans **Modifier** et enregistrer sur le PC. Rouvrir le cours et vérifier la mesure. Refaire la manipulation au stylet sur la tablette connectée.
4. Exporter la simulation, la réimporter dans Studio et comparer les valeurs. Conserver cet exemple comme test de référence pour le futur lecteur mobile.
