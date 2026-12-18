---
id: induction
titre: Des rails de Laplace à l’alternateur
niveau: Lycée
chapitre: Induction électromagnétique
---

::: etape 1 Le flux à travers le circuit
On déplace la barre BC à vitesse constante sur deux rails. Le champ est uniforme et perpendiculaire au tableau. Si la barre s’arrête, le flux devient-il nul ?
> prof: Choisir la normale sortante. Le curseur champ donne la composante signée du champ en teslas. Au repère, la largeur vaut 3,5 m et la hauteur 2 m. Le flux vaut donc 2,1 Wb. Recommencer avec v à zéro. La courbe est horizontale à 1,5 Wb. Au début, déplacer D pour changer la hauteur entre deux essais.
@animation
modele: libre
titre: Flux magnétique à travers ABCD
duree: 4
param: champ ; -0.5 ; 0.5 ; 0.05 ; 0.3 ; T
param: v ; -0.5 ; 0.5 ; 0.05 ; 0.5 ; m/s
param: h ; 1 ; 2.5 ; 0.1 ; 2 ; m
point: A ; 0 ; 0
point: B ; 2.5+v*t ; 0
point: C ; xb ; h+0
point: D ; 0 ; h
segment: A ; B
segment: B ; C
segment: C ; D
segment: D ; A
mesure: flux ; champ*h*xb ; Wb
repere: 2
@fin
:::

::: etape 2 Le sens du courant induit
Le sens positif du circuit est A, B, C, D puis A. La flèche MN indique le sens du courant dans la barre. Comment inverser ce courant sans retourner le champ ?
> prof: Garder les réglages fixes pendant chaque essai. La force électromotrice est l’opposé de la pente du flux. Par défaut, le flux augmente de 0,30 Wb par seconde. On lit donc −0,30 V et le courant descend de C vers B. Passer à v = −0,5 m/s, puis à zéro. Quand M et N coïncident, le courant est nul. On néglige l’auto-induction et la résistance totale est constante.
@animation
modele: libre
titre: Loi de Faraday et sens du courant
duree: 4
param: champ ; -0.5 ; 0.5 ; 0.05 ; 0.3 ; T
param: v ; -0.5 ; 0.5 ; 0.05 ; 0.5 ; m/s
param: h ; 1 ; 2.5 ; 0.1 ; 2 ; m
point: A ; 0 ; 0
point: B ; 2.5+v*t ; 0
point: C ; xb ; h+0
point: D ; 0 ; h
segment: A ; B
segment: B ; C
segment: C ; D
segment: D ; A
mesure: fem ; -champ*h*v ; V
point: M ; xb ; h/2
point: N ; xb ; ym+1.5*fem
vecteur: M ; N
repere: 2
@fin
:::

::: etape 3 La barre est lâchée
On lance maintenant une barre de 200 g à 1 m/s sur des rails horizontaux espacés de 20 cm. Le circuit reste fermé. Sans frottement mécanique, pourquoi la barre ralentit-elle ?
> prof: La hauteur du schéma est agrandie. MN représente la force de Laplace. Le courant induit crée une force opposée à la vitesse. L’énergie cinétique perdue se dissipe par effet Joule. On néglige l’auto-induction. Avec 0,5 T et une résistance r de 0,10 Ω, la constante de temps vaut 2 s. Au repère, la vitesse vaut environ 0,37 m/s. Doubler r et comparer au même instant. Le courant est plus faible à vitesse égale et la barre conserve environ 0,61 m/s.
@animation
modele: libre
titre: Freinage par induction
duree: 4
param: champ ; 0.1 ; 0.5 ; 0.05 ; 0.5 ; T
param: r ; 0.05 ; 0.2 ; 0.01 ; 0.1 ; Ω
relation: tau ; 5*r/champ^2
mesure: vitesse ; exp(-t/tau) ; m/s
relation: force ; -0.2*vitesse/tau
point: A ; 0 ; 0
point: B ; 2+tau*(1-vitesse) ; 0
point: C ; xb ; 2
point: D ; 0 ; 2
segment: A ; B
segment: B ; C
segment: C ; D
segment: D ; A
point: M ; xb ; 1
point: N ; xb+8*force ; 1
vecteur: M ; N
repere: 2
@fin
:::

::: etape 4 La bobine tourne
Le champ va du pôle nord au pôle sud. La bobine est vue de profil et OA est sa normale. Quand le flux total à travers les spires change-t-il de signe ?
> prof: Chaque spire a une aire de 0,01 m². Le curseur tours règle le nombre de spires. Avec 100 spires, 0,2 T et 0,5 Hz, le flux total part de 0,20 Wb. Le bouton Repère suit le premier quart de tour quand on change la fréquence. À cet instant, OA est perpendiculaire au champ et le flux s’annule. À une seconde, il vaut −0,20 Wb. Faire prédire la tension quand le flux passe par zéro.
@animation
modele: libre
titre: Flux total dans une bobine en rotation
duree: 4
param: champ ; 0.1 ; 0.5 ; 0.05 ; 0.2 ; T
param: f ; 0.25 ; 1 ; 0.25 ; 0.5 ; Hz
param: tours ; 50 ; 200 ; 10 ; 100
relation: omega ; 2*pi*f
relation: amplitude ; tours*0.01*champ
ligne: -3 ; -2.4 ; -4 ; -2.4 ; -4 ; 2.4 ; -3 ; 2.4 ; -3 ; -2.4
ligne: 3 ; -2.4 ; 4 ; -2.4 ; 4 ; 2.4 ; 3 ; 2.4 ; 3 ; -2.4
legende: N ; -3.5 ; 0
legende: S ; 3.5 ; 0
ligne: -3 ; 2.6 ; 3 ; 2.6
ligne: 2.7 ; 2.75 ; 3 ; 2.6 ; 2.7 ; 2.45
legende: B ; 0 ; 3
point: O ; 0 ; 0
cercle: O ; 2
liaison: A ; O ; 2 ; omega*t
ligne: -ya ; xa ; ya ; -xa
ligne: -ya+0.09*xa ; xa+0.09*ya ; ya+0.09*xa ; -xa+0.09*ya ; ya-0.09*xa ; -xa-0.09*ya ; -ya-0.09*xa ; xa-0.09*ya ; -ya+0.09*xa ; xa+0.09*ya
ligne: xa ; ya ; xa ; 0 ; 0 ; 0
mesure: flux ; amplitude*xa/2 ; Wb
repere: 1/(4*f)
@fin
:::

::: etape 5 La tension aux bornes de l’alternateur
On observe la même bobine à vide. Au premier quart de tour, le flux est nul. Que vaut alors la tension induite ?
> prof: La tension orientée comme la force électromotrice est maximale à cet instant car le flux décroît le plus vite. On lit environ 0,63 V au repère. À une seconde, la tension s’annule. Passer de 0,5 à 1 Hz et appuyer de nouveau sur Repère. Le premier maximum se déplace à 0,25 s. Il atteint environ 1,26 V. Revenir au graphe précédent pour vérifier que l’amplitude du flux ne dépend pas de la fréquence.
@animation
modele: libre
titre: Tension induite à vide
duree: 4
param: champ ; 0.1 ; 0.5 ; 0.05 ; 0.2 ; T
param: f ; 0.25 ; 1 ; 0.25 ; 0.5 ; Hz
param: tours ; 50 ; 200 ; 10 ; 100
relation: omega ; 2*pi*f
relation: amplitude ; tours*0.01*champ
ligne: -3 ; -2.4 ; -4 ; -2.4 ; -4 ; 2.4 ; -3 ; 2.4 ; -3 ; -2.4
ligne: 3 ; -2.4 ; 4 ; -2.4 ; 4 ; 2.4 ; 3 ; 2.4 ; 3 ; -2.4
legende: N ; -3.5 ; 0
legende: S ; 3.5 ; 0
ligne: -3 ; 2.6 ; 3 ; 2.6
ligne: 2.7 ; 2.75 ; 3 ; 2.6 ; 2.7 ; 2.45
legende: B ; 0 ; 3
point: O ; 0 ; 0
cercle: O ; 2
liaison: A ; O ; 2 ; omega*t
ligne: -ya ; xa ; ya ; -xa
ligne: -ya+0.09*xa ; xa+0.09*ya ; ya+0.09*xa ; -xa+0.09*ya ; ya-0.09*xa ; -xa-0.09*ya ; -ya-0.09*xa ; xa-0.09*ya ; -ya+0.09*xa ; xa+0.09*ya
ligne: xa ; ya ; xa ; 0 ; 0 ; 0
mesure: fem ; amplitude*omega*ya/2 ; V
repere: 1/(4*f)
@fin
:::
