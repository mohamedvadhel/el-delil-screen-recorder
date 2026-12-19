# Cours de mathématiques de 7e D (sciences de la nature)

Cours complets pour la classe du bac D en Mauritanie, rangés dans l’ordre du programme officiel (IGENRSE, version 0.3.1, août 2022, pages 237 à 262). L’horaire est de 5 heures par semaine, avec un coefficient de 6 au bac. Voir aussi [les expériences de mathématiques du secondaire](MATHS-MAURITANIE.md).

Chaque cours est un fichier `.tableau.md` du dossier [`lessons/`](../lessons), écrit dans le format de l’éditeur de cours décrit par [FORMAT.md](FORMAT.md) et [PROMPT-IA.md](PROMPT-IA.md), avec les mêmes types de blocs que le prompt IA. Il suit le découpage officiel en séances et contient :

- les définitions, propriétés et méthodes, avec des explications pas à pas ;
- des exemples corrigés, révélés par des pauses ;
- des animations à manipuler au tableau (modèles de Studio ou simulations libres) et des figures construites ;
- un encadré « À retenir » ;
- des exercices de cours (blocs `question`), chacun suivi de sa correction détaillée (étape 1.1, 2.1…) et d’une conclusion qui donne le résultat ;
- des notes privées pour le professeur (`> prof:`), qui disent quoi manipuler pendant l’enregistrement.

Les 38 cours sont fournis avec Studio : ils apparaissent dans la liste des cours et dans la bibliothèque (marqués « programme 7e D »), sans import. Seuls leurs titres sont chargés au démarrage ; le texte d’un cours est lu à son ouverture, puis gardé pour l’usage hors connexion. La liste est dans `src/ui/programme.ts` et vérifiée par `tests/unit/programme-7d.test.ts` : un nouveau fichier `lessons/7d-*` doit y être ajouté. Un cours modifié dans l’éditeur devient une copie personnelle, comme les exemples. Les exercices apparaissent comme des questions dans la navigation, avec leur correction juste après.

## Chapitre 1 · Nombres complexes (4 semaines)

| Cours | Fichier | Animations et figures |
| --- | --- | --- |
| 1 · Forme algébrique et opérations | [7d-complexes-1](../lessons/7d-complexes-1-forme-algebrique.tableau.md) | Affixe d’un point, somme et parallélogramme, figure du plan complexe |
| 2 · Conjugué et module | [7d-complexes-2](../lessons/7d-complexes-2-conjugue-module.tableau.md) | Conjugué et symétrie, inégalité triangulaire, figure cercle et médiatrice |
| 3 · Argument | [7d-complexes-3](../lessons/7d-complexes-3-argument.tableau.md) | Cercle trigonométrique (`trigo`), module et argument |
| 4 · Forme trigonométrique et forme exponentielle | [7d-complexes-4](../lessons/7d-complexes-4-forme-trigonometrique-exponentielle.tableau.md) | Produit de complexes (`complexe`), puissances successives |
| 5 · Interprétation géométrique | [7d-complexes-5](../lessons/7d-complexes-5-interpretation-geometrique.tableau.md) | Alignement et quotient réel, figure du triangle rectangle isocèle |
| 6 · Équations du premier et du second degré (2 séances) | [7d-complexes-6](../lessons/7d-complexes-6-equations-second-degre.tableau.md) | Racines d’un trinôme selon le discriminant |
| 7 · Équations du troisième degré | [7d-complexes-7](../lessons/7d-complexes-7-equations-troisieme-degre.tableau.md) | Courbe du polynôme et racines dans le plan |
| 8 · Complexes et configurations | [7d-complexes-8](../lessons/7d-complexes-8-complexes-et-configurations.tableau.md) | Triangle isocèle qui tourne, rotation (`rotation`), figures du carré et du pentagone |

Le cours 8 utilise l’écriture complexe d’une rotation comme outil de construction. Le programme de la série D ne détaille pas les transformations : la note du professeur le rappelle.

## Chapitre 2 · Suites numériques (3 semaines)

| Cours | Fichier | Animations et figures |
| --- | --- | --- |
| 1 · Modes de définition | [7d-suites-1](../lessons/7d-suites-1-modes-de-definition.tableau.md) | Construction en escalier, récurrence affine (`suite`) |
| 2 · Monotonie, bornes et suites périodiques | [7d-suites-2](../lessons/7d-suites-2-monotonie-bornes.tableau.md) | Croissante et majorée, points d’une suite périodique |
| 3 · Convergence, divergence et suites adjacentes | [7d-suites-3](../lessons/7d-suites-3-convergence-adjacentes.tableau.md) | Bande autour de la limite, suites adjacentes |
| 4 · Suites arithmétiques | [7d-suites-4](../lessons/7d-suites-4-suites-arithmetiques.tableau.md) | Points alignés d’une suite arithmétique |
| 5 · Suites géométriques | [7d-suites-5](../lessons/7d-suites-5-suites-geometriques.tableau.md) | Balle qui rebondit, point fixe d’une suite arithmético-géométrique (`suite`) |
| 6 · Raisonnement par récurrence | [7d-suites-6](../lessons/7d-suites-6-raisonnement-par-recurrence.tableau.md) | Effet domino : initialisation et hérédité |

Les exercices se répondent d’un cours à l’autre : la conjecture du cours 1 sur la suite homographique est démontrée au cours 4, et les résultats admis au cours 3 sont démontrés par récurrence au cours 6.

## Chapitre 3 · Généralités sur les fonctions (4 semaines)

| Cours | Fichier | Animations et figures |
| --- | --- | --- |
| 1 · Ensemble de définition et symétries | [7d-fonctions-1](../lessons/7d-fonctions-1-generalites-symetries.tableau.md) | Centre de symétrie d’une cubique |
| 2 · Limites, asymptotes et branches infinies | [7d-fonctions-2](../lessons/7d-fonctions-2-limites-asymptotes.tableau.md) | Hyperbole et asymptotes (`asymptotes`), écart à l’asymptote oblique |
| 3 · Continuité et valeurs intermédiaires | [7d-fonctions-3](../lessons/7d-fonctions-3-continuite-valeurs-intermediaires.tableau.md) | Droite horizontale qui coupe la courbe, lecture de la solution de x³ + x − 1 = 0 |
| 4 · Dérivabilité, tangentes et variations (2 séances) | [7d-fonctions-4](../lessons/7d-fonctions-4-derivabilite-variations.tableau.md) | Sécante qui devient tangente, tangente et dérivée (`tangente`), tableaux de variations |
| 5 · Points particuliers et étude complète | [7d-fonctions-5](../lessons/7d-fonctions-5-points-particuliers.tableau.md) | Point d’inflexion, dérivée d’une cubique (`tangente`), courbe d’une fonction homographique |
| 6 · Bijection et fonction réciproque | [7d-fonctions-6](../lessons/7d-fonctions-6-fonction-reciproque.tableau.md) | Courbes de f et de sa réciproque symétriques par rapport à y = x |

## Chapitre 4 · Primitives et calcul intégral (3 semaines)

| Cours | Fichier | Animations et figures |
| --- | --- | --- |
| 1 · Primitives (2 séances) | [7d-integrales-1](../lessons/7d-integrales-1-primitives.tableau.md) | Famille de primitives aux tangentes parallèles |
| 2 · Intégrale et propriétés | [7d-integrales-2](../lessons/7d-integrales-2-integrale-proprietes.tableau.md) | Somme de rectangles sous une parabole, intégrale algébrique (`integrale`) |
| 3 · Calcul d’aires | [7d-integrales-3](../lessons/7d-integrales-3-calcul-aire.tableau.md) | Balayage de l’aire entre deux courbes |
| 4 · Fonction définie par une intégrale et valeur moyenne | [7d-integrales-4](../lessons/7d-integrales-4-fonction-integrale-valeur-moyenne.tableau.md) | Valeur moyenne de sinus sur une arche |
| 5 · Intégration par parties | [7d-integrales-5](../lessons/7d-integrales-5-integration-par-parties.tableau.md) | Rectangle partagé par une parabole |

## Chapitre 5 · Fonctions logarithmes (4 semaines)

| Cours | Fichier | Animations et figures |
| --- | --- | --- |
| 1 · Logarithme népérien | [7d-logarithmes-1](../lessons/7d-logarithmes-1-logarithme-neperien.tableau.md) | Le logarithme comme une aire sous l’hyperbole, lecture du nombre e |
| 2 · Limites, dérivées et primitives (2 séances) | [7d-logarithmes-2](../lessons/7d-logarithmes-2-limites-derivees-primitives.tableau.md) | Courbe du logarithme et pente de sa tangente, tableaux de variations |
| 3 · Logarithme de base a et logarithme décimal | [7d-logarithmes-3](../lessons/7d-logarithmes-3-logarithme-base-a.tableau.md) | Logarithmes de base a passant par (a ; 1) |

## Chapitre 6 · Fonctions exponentielles (3 semaines)

| Cours | Fichier | Animations et figures |
| --- | --- | --- |
| 1 · Fonction exponentielle | [7d-exponentielles-1](../lessons/7d-exponentielles-1-fonction-exponentielle.tableau.md) | Exponentielle et logarithme symétriques par rapport à y = x |
| 2 · Limites, dérivées et primitives (2 séances) | [7d-exponentielles-2](../lessons/7d-exponentielles-2-limites-derivees-primitives.tableau.md) | Tangente à l’exponentielle, qui coupe l’axe une unité à gauche du point de contact |
| 3 · Exponentielle de base a et puissances réelles | [7d-exponentielles-3](../lessons/7d-exponentielles-3-exponentielle-base-a.tableau.md) | Exponentielles de base a passant par (1 ; a) |

## Chapitre 7 · Équations différentielles (2 semaines)

| Cours | Fichier | Animations et figures |
| --- | --- | --- |
| 1 · Équations homogènes du premier et du second ordre | [7d-equadiff-1](../lessons/7d-equadiff-1-equations-homogenes.tableau.md) | Champ de directions de y′ = ay, oscillateur sans frottement (`ressort`) |
| 2 · Équations avec second membre | [7d-equadiff-2](../lessons/7d-equadiff-2-equations-second-membre.tableau.md) | Refroidissement de Newton, charge d’un condensateur (`rc`) |

## Chapitre 8 · Probabilités et échantillonnage (4 semaines)

| Cours | Fichier | Animations et figures |
| --- | --- | --- |
| 1 · Dénombrement | [7d-probabilites-1](../lessons/7d-probabilites-1-denombrement.tableau.md) | Chemins de la planche de Galton (`galton`), triangle de Pascal |
| 2 · Probabilité discrète et loi binomiale (2 séances) | [7d-probabilites-2](../lessons/7d-probabilites-2-probabilite-discrete.tableau.md) | Loi binomiale pour dix essais (`binomiale`) |
| 3 · Lois continues (2 séances) | [7d-probabilites-3](../lessons/7d-probabilites-3-probabilite-continue.tableau.md) | Loi uniforme (`uniforme`), densité de la loi exponentielle |
| 4 · Intervalle de fluctuation et prise de décision | [7d-probabilites-4](../lessons/7d-probabilites-4-intervalle-fluctuation.tableau.md) | Fluctuation des fréquences (`echantillon`), intervalle qui rétrécit avec la taille |
| 5 · Intervalle de confiance et estimation | [7d-probabilites-5](../lessons/7d-probabilites-5-intervalle-confiance.tableau.md) | Précision d’un sondage, estimation de π (`montecarlo`) |

Les huit chapitres du programme sont couverts : 38 cours en tout.
