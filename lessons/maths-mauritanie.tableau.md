---
id: maths-mauritanie
titre: Huit expériences de mathématiques
niveau: Secondaire
chapitre: Géométrie et analyse
---

::: etape 1 Symétrie axiale
A et B se déplacent de part et d’autre de la droite (UV). Que peut-on dire de leur milieu H ?
> prof: En 2AS ou 3AS, arrêter au repère. Montrer que AH et HB sont égaux et que (UV) est perpendiculaire à (AB). Déplacer le curseur d pour changer la distance à l’axe.
@animation
modele: libre
titre: Le miroir vertical
duree: 6
param: d ; 1 ; 4 ; 0.25 ; 2
point: U ; 0 ; -4
point: V ; 0 ; 4
segment: U ; V
point: A ; -d ; t-3
point: H ; 0 ; ya
point: B ; d ; ya
segment: A ; B
trace: A
mesure: ab ; xb-xa ; u
courbe: non
repere: 3
@fin
:::

::: etape 2 Pythagore
Le triangle ABC est rectangle en A. Comment varie l’hypoténuse BC quand on éloigne C de A ?
> prof: En 3AS, laisser AB à 3 et aller au repère. AC vaut 4 et BC vaut 5. Tirer B horizontalement pour vérifier une autre configuration.
@animation
modele: libre
titre: Une hypoténuse variable
duree: 5
param: b ; 1 ; 6 ; 0.25 ; 3
point: A ; 0 ; 0
point: B ; b ; 0
point: C ; 0 ; 1+t
segment: A ; B
segment: B ; C
segment: C ; A
mesure: bc ; sqrt(b^2+yc^2) ; u
repere: 3
@fin
:::

::: etape 3 Thalès
M est sur [AB] et N sur [AC]. Le segment [MN] reste parallèle à [BC]. Si M est le milieu de [AB], combien mesure MN ?
> prof: En 4AS, AB vaut 6 et AC vaut 8. Au repère, AM et AN valent 3 et 4. MN vaut 5, la moitié de BC. Déplacer B ou C, puis comparer MN à la moitié de BC au repère. À la fin, MN vaut 90 % de BC.
@animation
modele: libre
titre: Une parallèle dans le triangle
duree: 8
param: b ; 2 ; 8 ; 0.5 ; 6
param: c ; 2 ; 8 ; 0.5 ; 8
relation: k ; 0.1+t/10
point: A ; 0 ; 0
point: B ; b ; 0
point: C ; 0 ; c
point: M ; k*b ; 0
point: N ; 0 ; k*c
segment: A ; B
segment: B ; C
segment: C ; A
segment: M ; N
mesure: mn ; sqrt(xm^2+yn^2) ; u
repere: 4
@fin
:::

::: etape 4 Barycentre
A et B portent les coefficients 1 et k. De quel côté se rapproche G quand k augmente ?
> prof: En 5e, garder AB à 8. Le coefficient k passe de 0,5 à 3,5. Au repère k vaut 1, G est le milieu. À la fin, AG vaut environ 6,22. Changer la longueur avec le curseur b.
@animation
modele: libre
titre: Deux coefficients positifs
duree: 6
param: b ; 4 ; 10 ; 0.5 ; 8
relation: k ; 0.5+t/2
point: A ; 0 ; 0
point: B ; b ; 0
point: G ; b*k/(1+k) ; 0
segment: A ; B
mesure: ag ; xg ; u
repere: 1
@fin
:::

::: etape 5 Multiplication par i
Dans le plan complexe, A a pour affixe z et B pour affixe iz. Quels sont l’angle orienté et le rapport des longueurs OB et OA ?
> prof: En 7e mathématiques ou sciences de la nature, partir de z réel positif. Au repère, z vaut 2i et iz vaut −2 avec le rayon initial. Modifier r puis vérifier que le quart de tour direct conserve le module.
@animation
modele: libre
titre: Un quart de tour direct
duree: 8
param: r ; 1 ; 4 ; 0.25 ; 2
point: O ; 0 ; 0
cercle: O ; r
liaison: A ; O ; r ; pi*t/4
point: B ; -ya ; xa
vecteur: O ; A
vecteur: O ; B
mesure: module ; sqrt(xb^2+yb^2)
courbe: non
repere: 2
@fin
:::

::: etape 6 Exponentielle et logarithme
A décrit la courbe de la fonction exponentielle. B s’obtient en échangeant les coordonnées de A. Sur quelle courbe se trouve B ?
> prof: En 7e, montrer la droite y = x. L’abscisse de A vaut t − 2. Au repère, A vaut (0, 1) et B vaut (1, 0). Suivre la trace de B et lire son ordonnée. Son abscisse reste strictement positive.
@animation
modele: libre
titre: Deux fonctions réciproques
duree: 3.5
point: U ; -2 ; -2
point: V ; 5 ; 5
segment: U ; V
point: A ; t-2 ; exp(t-2)
point: B ; ya ; ln(ya)
segment: A ; B
trace: B
mesure: ordonnee ; yb
courbe: non
repere: 2
@fin
:::

::: etape 7 Équation différentielle
Une grandeur vérifie y′ = −k y et y(0) = a. Comment sa courbe évolue-t-elle quand k augmente ?
> prof: En 7e mathématiques ou sciences de la nature, fixer a à 4 et k à 0,5. À t = 2, y vaut 4/e, soit environ 1,47. Rejouer avec k égal à 1 puis à 0. Le repère reste à 2.
@animation
modele: libre
titre: Une décroissance exponentielle
duree: 6
param: a ; 1 ; 6 ; 0.5 ; 4
param: k ; 0 ; 1 ; 0.1 ; 0.5
point: O ; 0 ; 0
point: X ; 6 ; 0
point: Y ; 0 ; 6
segment: O ; X
segment: O ; Y
point: M ; t ; a*exp(-k*t)
trace: M
mesure: valeur ; ym
repere: 2
@fin
:::

::: etape 8 Ellipse
M parcourt une ellipse de foyers F et G. Comment varie la somme des distances MF et MG ?
> prof: En 7e mathématiques, le demi-grand axe vaut 5 et le demi-petit axe vaut b. Au repère, b vaut initialement 3 et chaque distance vaut 5. Faire varier b sans changer le grand axe. La somme reste égale à 10.
@animation
modele: libre
titre: Deux foyers et une somme constante
duree: 8
param: b ; 1 ; 4.5 ; 0.5 ; 3
relation: c ; sqrt(25-b^2)
point: F ; -c ; 0
point: G ; c ; 0
point: M ; 5*cos(pi*t/4) ; b*sin(pi*t/4)
segment: F ; M
segment: M ; G
trace: M
mesure: somme ; sqrt((xm+c)^2+ym^2)+sqrt((xm-c)^2+ym^2) ; u
courbe: non
repere: 2
@fin
:::
