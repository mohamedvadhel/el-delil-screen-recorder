---
id: modeles-libres
titre: Quatre expériences par formules
niveau: Lycée
chapitre: Mouvements et géométrie
---

::: etape 1 Roue et projection
Le rayon tourne à vitesse angulaire constante. Suis le point A et sa projection B sur le diamètre horizontal. Comment varie la hauteur algébrique de A ?
> prof: Le rayon vaut 2 m et la vitesse angulaire 2 rad/s. Doubler le rayon double l’amplitude. Doubler la vitesse angulaire divise la période par deux.
@animation
modele: libre
titre: Roue et projection
duree: 6
param: r ; 1 ; 4 ; 0.1 ; 2 ; m
param: w ; 1 ; 3 ; 0.1 ; 2 ; rad/s
point: O ; 0 ; 0
cercle: O ; r
liaison: A ; O ; r ; w*t+pi/4
point: B ; xa ; 0
segment: A ; B
mesure: h ; ya ; m
repere: 3
@fin
:::

::: etape 2 Deux mobiles sur une droite
A et B se déplacent dans le même sens. À quel instant le premier rattrape-t-il le second ? Comment le voir sur le graphique de leur distance ?
> prof: Avec les réglages initiaux, A parcourt 3 m/s et B avance à 1 m/s avec 6 m d’avance. La rencontre a lieu à 3 s. Le repère reste à 3 s si les vitesses changent.
@animation
modele: libre
titre: Distance entre deux mobiles
duree: 5
param: u ; 1 ; 5 ; 0.5 ; 3 ; m/s
param: v ; 0 ; 4 ; 0.5 ; 1 ; m/s
point: A ; u*t ; 0
point: B ; 6+v*t ; 0
segment: A ; B
mesure: d ; abs(xb-xa) ; m
repere: 3
@fin
:::

::: etape 3 La cycloïde
Une roue de rayon r roule vers la droite sans glisser. Un point A sur son bord touche le sol au départ. Sa trajectoire est-elle un cercle ?
> prof: La roue fait un tour en 4 secondes. Au repère, A atteint une hauteur de 2r. À la fin, la roue a avancé de 2πr et le point revient au sol. Modifier le rayon puis comparer les deux hauteurs.
@animation
modele: libre
titre: Roulement sans glissement
duree: 4
param: r ; 0.5 ; 2 ; 0.1 ; 1 ; m
relation: angle ; pi*t/2
point: C ; r*angle ; r
cercle: C ; r
liaison: A ; C ; r ; -pi/2-angle
trace: A
mesure: h ; ya ; m
repere: 2
@fin
:::

::: etape 4 La distance la plus courte
Déplace le point P au départ. M avance sur l’axe horizontal à 1 m/s. Quand la distance PM est-elle minimale ?
> prof: À t = 0, tirer P à la souris ou au stylet. La distance minimale est la hauteur de P. La flèche représente le déplacement de P vers M, et non une force.
@animation
modele: libre
titre: Distance à un point mobile
duree: 8
param: a ; 1 ; 7 ; 0.1 ; 4 ; m
param: b ; 1 ; 4 ; 0.1 ; 3 ; m
point: O ; 0 ; 0
point: F ; 8 ; 0
segment: O ; F
point: P ; a ; b
point: M ; t ; 0
vecteur: P ; M
relation: ecart ; xm-xp
mesure: d ; sqrt(ecart^2+(ym-yp)^2) ; m
repere: 4
@fin
:::
