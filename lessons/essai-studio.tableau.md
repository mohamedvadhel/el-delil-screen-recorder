---
id: essai-studio-simulations
titre: Six expériences pour essayer Studio
niveau: Lycée
chapitre: Physique, chimie, sciences naturelles et mathématiques
---

::: etape 1 Force de Laplace
Choisis Champ perpendiculaire. La force vaut 120 mN. Passe le courant de 2 A à −2 A. Quelle indication change de sens ?
> prof: Le sens positif du courant est vers la droite. Le point dans un cercle indique une force sortante, la croix une force entrante. Choisir Champ perpendiculaire. Pour 2 A, 20 cm et 0,3 T, on obtient 120 mN. Inverser I, puis B. Une seule inversion change le sens, deux inversions le rétablissent. Comparer à 180° et à 270°.
@animation
modele: laplace | I=2 ; L=20 ; B=0.3
@fin
:::

::: etape 2 Alternateur
Clique sur Repère. Passe la fréquence f de 0,5 à 1 Hz et clique encore sur Repère. Le premier maximum arrive-t-il deux fois plus tôt ?
> prof: La tension orientée comme la force électromotrice est maximale à cet instant car le flux décroît le plus vite. On lit environ 0,63 V au repère. À une seconde, la tension s’annule. Passer de 0,5 à 1 Hz et appuyer de nouveau sur Repère. Le premier maximum se déplace à 0,25 s. Il atteint environ 1,26 V.
@animation
modele: libre
titre: Tension induite à vide
duree: 4
param: champ ; 0.1 ; 0.5 ; 0.05 ; 0.2 ; T
param: f ; 0.25 ; 1 ; 0.25 ; 0.5 ; Hz
param: tours ; 50 ; 200 ; 10 ; 100
relation: omega ; 2*pi*f
relation: amplitude ; tours*0.01*champ
point: O ; 0 ; 0
point: P ; 3 ; 0
vecteur: O ; P
cercle: O ; 2
liaison: A ; O ; 2 ; omega*t
point: H ; xa ; 0
segment: A ; H
mesure: fem ; amplitude*omega*ya/2 ; V
repere: 1/(4*f)
@fin
:::

::: etape 3 Oscillations RLC
Les points C, L et J indiquent les énergies du condensateur, de la bobine et les pertes par effet Joule. Lance la lecture puis compare les courbes à 2 Ω et à 0 Ω.
> prof: Chaque indicateur se lit de gauche à droite, de 0 à 0,50 J. La somme des trois énergies reste égale à 0,50 J. Comparer le réglage initial de 2 Ω à 0 Ω puis à 6 Ω. Au repère, le courant s’annule pour la première fois après le départ. Avec 2 Ω, la tension atteint environ −7,29 V. La plage de réglage reste dans le régime pseudo-périodique pour r positif.
@animation
modele: libre
titre: Oscillations libres et pertes par effet Joule
duree: 3
param: r ; 0 ; 16 ; 0.5 ; 2 ; Ω
relation: alpha ; r/2
relation: w ; sqrt(100-alpha^2)
relation: enveloppe ; exp(-alpha*t)
mesure: tension ; 10*enveloppe*(cos(w*t)+alpha*sin(w*t)/w) ; V
relation: courant ; 10*enveloppe*sin(w*t)/w
relation: ec ; 0.005*tension^2
relation: el ; 0.5*courant^2
point: A ; 0 ; 2
point: B ; 5 ; 2
point: D ; 0 ; 0
point: E ; 5 ; 0
point: F ; 0 ; -2
point: G ; 5 ; -2
segment: A ; B
segment: D ; E
segment: F ; G
point: C ; 10*ec ; 2.45
point: L ; 10*el ; 0.45
point: J ; 10*(0.5-ec-el) ; -1.55
repere: pi/sqrt(100-(r/2)^2)
@fin
:::

::: etape 4 Dosage acide-base
On dose 20 mL d’acide chlorhydrique par de la soude à la même concentration, à 25 °C. Choisis Équivalence. Double la concentration de la base puis cherche le nouveau volume équivalent.
> prof: Utilise Équivalence pour atteindre 20 mL et pH 7. Double la concentration de la base, puis compare les courbes. Les couleurs sont des repères graphiques.
@animation
modele: dosage | va=20 ; ca=50 ; cb=50
@fin
:::

::: etape 5 Cycle cardiaque
Lance la lecture et observe les valves. Le ventricule éjecte 70 mL à chaque battement. Augmente la fréquence cardiaque en gardant les volumes fixes. Comment change le débit ?
> prof: Les barres indiquent les valves fermées et les flèches le sens du flux. Le volume éjecté vaut 120 − 50 = 70 mL, soit 5,25 L/min à 75 battements par minute. Modifier la fréquence à volumes fixés et comparer le débit.
@animation
modele: coeur | fc=75 ; vtd=120 ; vts=50
@fin
:::

::: etape 6 Volume en 3D
Fais tourner le tétraèdre. Le volume change-t-il ? Choisis Modifier la figure, sélectionne D et passe sa coordonnée z de 4 à 2. Compare avec le volume initial.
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
