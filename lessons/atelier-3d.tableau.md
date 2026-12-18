---
id: atelier-3d
titre: Trois figures à manipuler
niveau: Lycée
chapitre: Géométrie dans l’espace
---

::: etape 1 Un sommet commun
Dans le triangle ABC, quelles longueurs peuvent changer si on déplace uniquement le point C ?
> prof: Survoler la figure puis choisir Modifier la figure. Déplacer C. Les segments AC et BC suivent le sommet, AB reste fixe. Tirer ensuite sur le milieu de AB pour déplacer A et B ensemble. Choisir Annuler pour comparer.
@animation
modele: libre
titre: Figure interactive
espace: 4 ; 0 ; 90 ; 100
duree: 1
courbe: non
point: A ; -3 ; -2 ; 0
point: B ; 3 ; -2 ; 0
point: C ; 0 ; 3 ; 0
segment: A ; B
segment: B ; C
segment: C ; A
mesure: points ; 3
@fin
:::

::: etape 2 Hauteur et volume
La base ABC du tétraèdre reste fixe. Que devient son volume si la hauteur est divisée par deux ?
> prof: Choisir Modifier la figure puis D. Passer la coordonnée z de 4 à 2. La base mesure 15 unités d’aire. Le volume passe de 20 à 10 unités de volume. Comparer les vues Dessus et Oblique, puis masquer les outils avec Vue seule.
@animation
modele: libre
titre: Figure interactive – volume ABCD
espace: 4 ; 32 ; 30 ; 100
duree: 1
courbe: non
point: A ; -3 ; -2 ; 0
point: B ; 3 ; -2 ; 0
point: C ; 0 ; 3 ; 0
point: D ; 0 ; 0 ; 4
tetraedre: A ; B ; C ; D
mesure: volume ; 20 ; u³
@fin
:::

::: etape 3 Une sphère et son rayon
La sphère a pour centre A et passe par B. Son rayon change-t-il quand on déplace toute la sphère ?
> prof: Ouvrir Modifier la figure. Déplacer B seul pour changer le rayon, puis déplacer le contour de la sphère. Dans ce dernier cas A et B subissent la même translation et la longueur AB ne change pas. Tourner la vue pour repérer l’équateur en pointillés.
@animation
modele: libre
titre: Figure interactive
espace: 3 ; 24 ; 25 ; 100
duree: 1
courbe: non
point: A ; 0 ; 0 ; 0
point: B ; 3 ; 0 ; 0
segment: A ; B
sphere: A ; sqrt((xb-xa)^2+(yb-ya)^2+(zb-za)^2)
mesure: points ; 2
@fin
:::
