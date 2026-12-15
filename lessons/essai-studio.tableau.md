---
id: essai-studio-simulations
titre: Six expériences pour essayer Studio
niveau: Lycée
chapitre: Physique, chimie, sciences naturelles et mathématiques
---

::: etape 1 Force de Laplace
Choisis Champ perpendiculaire. La force vaut 120 mN. Passe le courant de 2 A à −2 A. Quelle indication change de sens ?
> prof: Le sens positif du courant est vers la droite. Le point dans un cercle indique une force sortante, la croix une force entrante. Glisser sur le cercle pour régler l’angle ou choisir Champ perpendiculaire. Pour 2 A, 20 cm et 0,3 T, on obtient 120 mN. Inverser I, puis B. Une seule inversion change le sens, deux inversions le rétablissent. Comparer à 180° et à 270°.
@animation
modele: laplace | I=2 ; L=20 ; B=0.3
@fin
:::

::: etape 2 Alternateur
La bobine tourne entre les pôles N et S. OA indique sa normale. Clique sur Repère. Passe la fréquence f de 0,5 à 1 Hz et clique encore sur Repère. Le premier maximum arrive-t-il deux fois plus tôt ?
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

::: etape 3 Oscillations RLC
Sous le circuit, les points C, L et J indiquent les énergies du condensateur, de la bobine et les pertes par effet Joule. Lance la lecture puis compare les courbes à 2 Ω et à 0 Ω.
> prof: La flèche i sur le fil inférieur suit le sens du courant. Chaque indicateur se lit de gauche à droite, de 0 à 0,50 J. La somme des trois énergies reste égale à 0,50 J. Comparer le réglage initial de 2 Ω à 0 Ω puis à 6 Ω. Au repère, le courant s’annule pour la première fois après le départ. Avec 2 Ω, la tension atteint environ −7,29 V. La plage de réglage reste dans le régime pseudo-périodique pour r positif.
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
ligne: 0 ; 3 ; 0 ; 6 ; 0.8 ; 6
ligne: 0.8 ; 6 ; 0.8 ; 6.32 ; 2.8 ; 6.32 ; 2.8 ; 5.68 ; 0.8 ; 5.68 ; 0.8 ; 6
legende: R ; 1.8 ; 6.95
ligne: 2.8 ; 6 ; 3.6 ; 6
ligne: 3.6 ; 6 ; 3.7 ; 6.25 ; 3.9 ; 6.33 ; 4.1 ; 6.25 ; 4.2 ; 6 ; 4.3 ; 6.25 ; 4.5 ; 6.33 ; 4.7 ; 6.25 ; 4.8 ; 6 ; 4.9 ; 6.25 ; 5.1 ; 6.33 ; 5.3 ; 6.25 ; 5.4 ; 6 ; 5.5 ; 6.25 ; 5.7 ; 6.33 ; 5.9 ; 6.25 ; 6 ; 6
legende: L ; 4.8 ; 6.95
ligne: 6 ; 6 ; 7 ; 6 ; 7 ; 4.7
ligne: 6.3 ; 4.7 ; 7.7 ; 4.7
ligne: 6.3 ; 4.3 ; 7.7 ; 4.3
legende: C ; 8.35 ; 4.5
ligne: 7 ; 4.3 ; 7 ; 3 ; 0 ; 3
legende: i ; 3.5 ; 3.75
ligne: 3.5 ; 3 ; 3.5+2*courant ; 3
ligne: 3.5+1.6*courant ; 3+0.3*courant ; 3.5+2*courant ; 3 ; 3.5+1.6*courant ; 3-0.3*courant
ligne: 0 ; 1 ; 5 ; 1
ligne: 0 ; -0.5 ; 5 ; -0.5
point: C ; 10*ec ; 1
point: L ; 10*el ; -0.5
ligne: 0 ; -2 ; 5 ; -2
point: J ; 10*(0.5-ec-el) ; -2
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
> prof: OG désigne l’oreillette gauche et VG le ventricule gauche. Les deux valves s’ouvrent dans le sens de la circulation indiqué par les flèches. Le volume éjecté vaut 120 − 50 = 70 mL, soit 5,25 L/min à 75 battements par minute. Modifier la fréquence à volumes fixés et comparer le débit.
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
