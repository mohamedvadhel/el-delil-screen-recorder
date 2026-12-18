---
id: geometrie-3d
titre: De la droite aux sections de solides
niveau: Lycée
chapitre: Géométrie dans l’espace
---

::: etape 1 Distance d’un point à un plan
Le point $M(t,0,1+t)$ se déplace sur une droite. On note $H$ son projeté orthogonal sur le plan $z=0$. Quand la distance $MH$ est-elle nulle ?
> prof: Choisir Face puis Distance minimale. Pour t = −1, M et H coïncident. Revenir à la vue initiale. Régler k à 0 pour obtenir une parallèle, puis h à 0 pour placer toute la droite dans le plan. La hauteur signée est h + kt.
@animation
modele: droiteplan | h=1 ; k=1
@fin
:::

::: etape 2 Combien de côtés dans la section du cube ?
Dans un cube $[0,a]^3$, on déplace le plan $x+y+z=sa$. Peut-on obtenir un hexagone régulier ?
> prof: Avancer de s = 0 à 3. N compte les sommets distincts de la section. Aux positions 1 et 2 on observe un triangle. À 1,5, les six sommets sont les milieux de six arêtes. Pour regarder perpendiculairement au plan, régler l’azimut à 135° et l’élévation à 35°.
@animation
modele: cube | a=4
@fin
:::

::: etape 3 Du point de tangence au grand cercle
Une sphère de rayon $R=5$ cm est coupée par un plan horizontal à distance $d=3$ cm du centre. Quel est le rayon $r$ du cercle de section ?
> prof: Régler l’altitude à 60 % ou −60 %. En vue de face, repérer le triangle rectangle. Par Pythagore, r² = 25 − 9 = 16. Comparer la vue de dessus au grand cercle. Aux pôles, il reste un point.
@animation
modele: sphere | r=5
@fin
:::

::: etape 4 Signe du produit scalaire
Deux vecteurs ont pour normes 4 et 3. Comment le signe de leur produit scalaire dépend-il de leur angle ?
> prof: Choisir Face et régler β à 90° pour voir l’angle en vraie grandeur. Le point orange est le projeté de l’extrémité de v sur l’axe de u. Passer de 60° à 90° puis à 120°. Le produit vaut 6, puis 0, puis −6. Modifier β sans changer θ pour montrer que le produit reste constant.
@animation
modele: vecteurs | u=4 ; v=3 ; inclinaison=55
@fin
:::
