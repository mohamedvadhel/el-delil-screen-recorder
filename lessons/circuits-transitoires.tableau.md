---
id: circuits-transitoires
titre: Du courant dans une bobine aux oscillations électriques
niveau: Lycée
chapitre: Circuits RL, LC et RLC série
---

::: etape 1 Fermeture du circuit RL
On branche une résistance et une bobine idéale en série sur une source de 6 V. Sur l’échelle AB de 0 à 6 V, M indique la tension de la résistance. L’écart horizontal entre M et B donne celle de la bobine. Pourquoi le courant ne s’établit-il pas instantanément ?
> prof: La bobine s’oppose à la variation du courant. À la fermeture, la tension à ses bornes vaut 6 V. Appuyer sur Repère pour atteindre une constante de temps L/R. Avec 3 H et 3 Ω, on lit 1,26 A à 1 s, soit environ 63 % des 2 A finaux. Doubler l’inductance l et retrouver le même courant à 2 s. Doubler ensuite r et observer aussi la limite du courant.
@animation
modele: libre
titre: Établissement du courant
duree: 6
param: r ; 2 ; 6 ; 0.5 ; 3 ; Ω
param: l ; 1 ; 6 ; 0.5 ; 3 ; H
relation: tau ; l/r
mesure: courant ; 6*(1-exp(-t/tau))/r ; A
point: A ; 0 ; 0
point: B ; 6 ; 0
segment: A ; B
point: M ; r*courant ; 0.6
repere: l/r
@fin
:::

::: etape 2 Décharge de la bobine
La source est retirée et la boucle RL reste fermée. Le courant initial vaut 2 A. Le point M montre la fraction de courant restante sur AB. Le courant peut-il disparaître d’un seul coup ?
> prof: La bobine restitue de l’énergie à la résistance qui la dissipe par effet Joule. Au repère, le courant vaut environ 0,74 A. Conserver cet essai et doubler r à inductance constante. La même valeur est atteinte deux fois plus tôt. On impose ici le même courant initial pour chaque essai.
@animation
modele: libre
titre: Décroissance du courant
duree: 6
param: r ; 2 ; 6 ; 0.5 ; 3 ; Ω
param: l ; 1 ; 6 ; 0.5 ; 3 ; H
mesure: courant ; 2*exp(-r*t/l) ; A
point: A ; 0 ; 0
point: B ; 6 ; 0
segment: A ; B
point: M ; 3*courant ; 0.6
repere: l/r
@fin
:::

::: etape 3 Transfert d’énergie dans un circuit LC
Un condensateur de 10 mF chargé à 10 V est relié à une bobine idéale. Sur la ligne du haut, C indique l’énergie électrique. Sur celle du bas, L indique l’énergie magnétique. L’extrémité droite de chaque ligne correspond à 0,50 J. Que devient l’énergie quand la tension s’annule ?
> prof: Le courant initial est nul. Les deux lignes se lisent de gauche à droite, de 0 à 0,50 J. Au premier quart de période, toute l’énergie est dans la bobine. À la demi-période, le condensateur est rechargé avec la polarité opposée. Passer de 1 H à 4 H et comparer les instants du premier transfert complet avec Repère.
@animation
modele: libre
titre: Tension et échange des énergies
duree: 3
param: l ; 1 ; 4 ; 0.5 ; 1 ; H
relation: phase ; t/sqrt(0.01*l)
mesure: tension ; 10*cos(phase) ; V
relation: courant ; sqrt(1/l)*sin(phase)
relation: ec ; 0.005*tension^2
relation: el ; 0.5*l*courant^2
ligne: 0 ; 3 ; 0 ; 6 ; 3.6 ; 6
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
repere: pi*sqrt(0.01*l)/2
@fin
:::

::: etape 4 Amortissement dans un circuit RLC
On ajoute une résistance en série avec la bobine de 1 H et le condensateur de 10 mF. C et L indiquent les énergies électrique et magnétique. J indique l’énergie dissipée par effet Joule. Pourquoi la tension atteint-elle des sommets de plus en plus bas ?
> prof: La flèche i sur le fil inférieur suit le sens du courant. Chaque indicateur se lit de gauche à droite, de 0 à 0,50 J. La somme des trois énergies reste égale à 0,50 J. Partir de r = 0 Ω puis comparer à 2 Ω et à 6 Ω. Au repère, le courant s’annule pour la première fois après le départ. Avec 2 Ω, la tension atteint environ −7,29 V. La plage de réglage reste dans le régime pseudo-périodique pour r positif.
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
