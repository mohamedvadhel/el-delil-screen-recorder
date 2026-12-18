---
id: constructions-3d
titre: Construire en trois dimensions
niveau: Lycée
chapitre: Géométrie et fonctions
---

::: etape 1 Volume d’un tétraèdre
La base ABC est un triangle rectangle de côtés perpendiculaires 4 et 3 cm. Le sommet D monte à la verticale de A. Comment varie le volume ?
> prof: Choisir Repère. La base vaut 6 cm². À 2 s, la hauteur vaut 3 cm et le volume 6 cm³. Faire varier la vitesse de montée puis tourner la caméra. Seule la vitesse change la pente de la courbe.
@animation
modele: libre
espace: 4.5 ; -32 ; 26 ; 100
titre: Volume du tétraèdre
duree: 4
param: v ; 0 ; 1 ; 0.1 ; 1 ; cm/s
point: A ; -2 ; -1 ; -1
point: B ; 2 ; -1 ; -1
point: C ; -2 ; 2 ; -1
point: D ; xa ; ya ; za+1+v*t
tetraedre: A ; B ; C ; D
distance: h ; D ; A ; B ; C
mesure: volume ; (xb-xa)*(yc-ya)*h/6 ; cm³
repere: 2
@fin
:::

::: etape 2 Traversée d’un plan
Un point M suit une droite oblique. À quel instant rencontre-t-il le plan ABC ?
> prof: Observer le signe de la hauteur puis choisir Repère. Le point M et son projeté H coïncident à 2 s. Modifier la pente et vérifier que l’instant de passage reste le même.
@animation
modele: libre
espace: 5 ; 20 ; 28 ; 100
titre: Intersection avec le plan horizontal
duree: 4
param: k ; 0.5 ; 1.5 ; 0.1 ; 1
point: A ; -3 ; -2 ; 0
point: B ; 3 ; -2 ; 0
point: C ; -3 ; 2 ; 0
plan: A ; B ; C
point: P ; -2 ; 0 ; -2*k
point: Q ; 2 ; 0 ; 2*k
droite: P ; Q
point: M ; t-2 ; 0 ; k*(t-2)
point: H ; xm ; ym ; 0
vecteur: H ; M
mesure: hauteur ; zm ; cm
repere: 2
@fin
:::

::: etape 3 Diagonale et sphère circonscrite
Un pavé droit est centré en O. A et B sont deux sommets opposés. Quel rayon doit avoir une sphère centrée en O pour passer par les huit sommets ?
> prof: Observer le milieu de la diagonale. Le rayon OB est la moitié de AB. Comparer deux hauteurs du pavé en conservant le premier essai.
@animation
modele: libre
espace: 4
titre: Sphère circonscrite au pavé
duree: 4
param: a ; 1 ; 2 ; 0.1 ; 2 ; cm
point: O ; 0 ; 0 ; 0
point: A ; -a ; -1 ; -1-t/4
point: B ; -xa ; -ya ; -za
pave: A ; B
segment: A ; B
relation: r ; sqrt(xb^2+yb^2+zb^2)
sphere: O ; r
mesure: rayon ; r ; cm
repere: 2
@fin
:::

::: etape 4 Une hélice paramétrée
Que devient la trajectoire de M lorsque la vitesse verticale s’annule ?
> prof: Observer de dessus puis de face. Régler v à zéro pour obtenir un cercle. À vitesse verticale constante, deux tours durent huit secondes.
@animation
modele: libre
espace: 4
titre: Mouvement hélicoïdal
duree: 8
param: v ; -0.5 ; 0.5 ; 0.1 ; 0.5 ; cm/s
relation: angle ; pi*t/2
point: H ; 0 ; 0 ; v*(t-4)
point: M ; 2*cos(angle) ; 2*sin(angle) ; zh
vecteur: H ; M
trace: M
mesure: altitude ; zm ; cm
repere: 4
@fin
:::
