---
id: calculs-3d
titre: Intersections, projections et sections
niveau: Lycée
chapitre: Géométrie dans l’espace
---

::: etape 1 Intersection ou projection ?
La droite PQ coupe le plan ABC en I. H est le projeté orthogonal de P sur ce plan. Pourquoi la longueur PH est-elle inférieure ou égale à PI ?
> prof: Choisir Repère. Le pied H est fixe, I se déplace quand Q se déplace. PH vaut 2 cm. En fin de parcours, Q est à la verticale de P et I rejoint H. Tourner la scène puis choisir Dessus.
@animation
modele: libre
titre: Deux chemins vers le plan
espace: 5 ; 15 ; 32 ; 100
duree: 4
point: A ; -3 ; -2 ; 0
point: B ; 3 ; -2 ; 0
point: C ; -3 ; 2 ; 0
point: P ; -1 ; 0 ; 2
point: Q ; 3-t ; 0 ; -1
plan: A ; B ; C
droite: P ; Q
intersection: I ; P ; Q ; A ; B ; C
projection: H ; P ; A ; B ; C
segment: P ; H
segment: H ; I
distance: longueur ; P ; I
mesure: trajet ; longueur ; cm
repere: 2
@fin
:::

::: etape 2 Angle de deux demi-droites
I est le point commun aux droites AB et CD. Comment évolue l’angle entre les demi-droites IB et ID quand D se déplace ?
> prof: Choisir Dessus puis Repère. À 2 s les droites sont perpendiculaires. La mesure de BID passe de 45° à 135°. Distinguer l’angle des demi-droites de l’angle aigu entre les droites.
@animation
modele: libre
titre: Mesurer un angle
espace: 4 ; 0 ; 90 ; 100
duree: 4
point: A ; -2 ; 0 ; 0
point: B ; 2 ; 0 ; 0
point: D ; 2-t ; 2 ; 0
point: C ; -xd ; -yd ; 0
droite: A ; B
droite: C ; D
intersection: I ; A ; B ; C ; D
vecteur: I ; B
vecteur: I ; D
angle: alpha ; B ; I ; D
mesure: angle ; alpha ; °
repere: 2
@fin
:::

::: etape 3 Section d’une sphère
Un plan monte de −3 à 3 cm. Pour quelles hauteurs la section de la sphère de rayon 2 cm est-elle un cercle, un point ou l’ensemble vide ?
> prof: À 1 s et 5 s, le point orange marque la tangence. Avant 1 s et après 5 s, la section est vide. Au repère la section est un grand cercle d’aire 4π cm². Faire varier le rayon.
@animation
modele: libre
titre: Du contact au grand cercle
espace: 5
duree: 6
param: r ; 1 ; 3 ; 0.1 ; 2 ; cm
point: O ; 0 ; 0 ; 0
point: A ; -2.5 ; -2.5 ; t-3
point: B ; 2.5 ; -2.5 ; za
point: C ; -2.5 ; 2.5 ; za
sphere: O ; r
plan: A ; B ; C
masquer: A ; B ; C
section: aire ; A ; B ; C ; sphere ; O
mesure: surface ; aire ; cm²
repere: 3
@fin
:::

::: etape 4 Une coupe oblique du cube
On déplace un plan perpendiculaire à la grande diagonale PQ d’un cube de côté 2 cm. Quelle est la forme de la section au passage par le centre ?
> prof: Choisir Repère puis tourner autour du cube. La section est un hexagone régulier d’aire 3√3 cm². Au départ et à la fin la section se réduit à un sommet.
@animation
modele: libre
titre: Hexagone dans un cube
espace: 2.6 ; 92 ; 32 ; 100
duree: 6
point: P ; -1 ; -1 ; -1
point: Q ; 1 ; 1 ; 1
relation: h ; t/3-1
point: A ; h-1.2 ; h+1.2 ; h
point: B ; h+1.2 ; h-1.2 ; h
point: C ; h-0.8 ; h-0.8 ; h+1.6
pave: P ; Q
plan: A ; B ; C
masquer: A ; B ; C
section: aire ; A ; B ; C ; pave ; P ; Q
mesure: surface ; aire ; cm²
repere: 3
@fin
:::

::: etape 5 Une section parallèle à la base
Dans un tétraèdre de hauteur 4 cm, la base est un triangle rectangle de côtés perpendiculaires 4 et 3 cm. Quelle aire obtient-on à mi-hauteur ?
> prof: Choisir Repère. Le rapport des longueurs vaut 1/2 et le rapport des aires vaut 1/4. Comparer 1,5 cm² à 6 cm² au départ. À la fin la section se réduit au sommet D.
@animation
modele: libre
titre: Aire et similitude
espace: 4.5 ; -32 ; 26 ; 100
duree: 4
point: A ; -2 ; -1 ; -2
point: B ; 2 ; -1 ; -2
point: C ; -2 ; 2 ; -2
point: D ; xa ; ya ; 2
point: E ; xa ; ya ; t-2
point: F ; xb ; yb ; ze
point: G ; xc ; yc ; ze
tetraedre: A ; B ; C ; D
masquer: E ; F ; G
section: aire ; E ; F ; G ; tetraedre ; A ; B ; C ; D
mesure: surface ; aire ; cm²
repere: 2
@fin
:::
