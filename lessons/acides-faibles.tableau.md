---
id: acides-faibles
titre: De la dilution à la demi-équivalence
niveau: Lycée
chapitre: Acides faibles et bases conjuguées
---

::: etape 1 Pourquoi le pH augmente-t-il moins que prévu ?
On dilue un acide faible monoprotique. À gauche, A indique le volume initial et M le volume total. À droite, on suit le pH au cours de la dilution. Quand le volume est multiplié par dix, le pH augmente-t-il d’une unité ?
> prof: Le curseur c règle la concentration initiale en mmol/L. À 25 °C, avec les valeurs de l’acide éthanoïque (pKa de 4,76 et concentration initiale de 100 mmol/L), le pH passe de 2,88 à 3,39 au repère. La fraction dissociée augmente. On utilise les concentrations à la place des activités et on néglige l’autoprotolyse de l’eau. Les secondes correspondent à la démonstration, l’équilibre est supposé atteint à chaque instant.
@animation
modele: libre
titre: Dilution et pH
duree: 10
param: c ; 20 ; 100 ; 10 ; 100 ; mmol/L
param: pka ; 3 ; 6 ; 0.01 ; 4.76
relation: facteur ; 1+t
relation: conc ; c/(1000*facteur)
relation: ka ; 10^(-pka)
relation: h ; 2*conc/(1+sqrt(1+4*conc/ka))
mesure: ph ; -log(h)
point: O ; 0 ; 0
point: A ; 1 ; 0
point: B ; 11 ; 0
segment: O ; B
point: M ; facteur ; 0.95
repere: 9
@fin
:::

::: etape 2 Quelle forme prédomine ?
Le pH imposé passe de 2 à 8 à raison d’une unité par seconde. Le point M partage AB entre la forme acide à gauche et la base conjuguée à droite. À quel pH les deux formes sont-elles aussi abondantes ?
> prof: L’axe horizontal du graphe indique le temps. Ajouter 2 à sa valeur pour lire le pH. À 2,76 s, le pH vaut 4,76 et la forme basique représente 50 % du total. Changer pka et cliquer sur Repère. Une unité de pH au-dessus du pKa, il y a dix fois plus de base que d’acide.
@animation
modele: libre
titre: Pourcentage de la forme basique
duree: 6
param: pka ; 3 ; 6 ; 0.01 ; 4.76
relation: ph ; 2+t
mesure: base ; 100/(1+10^(pka-ph))
point: A ; 0 ; 0
point: B ; 6 ; 0
segment: A ; B
point: M ; 6*(1-base/100) ; 0.6
repere: pka-2
@fin
:::

::: etape 3 À mi-chemin de l’équivalence
On dose 20 mL d’acide faible à 0,10 mol/L par une base forte. La simulation commence à 10 % du volume équivalent et dure 8 s. M indique la fraction neutralisée de gauche à droite. Que vaut le pH quand M est au milieu ?
> prof: Le débit vaut 1 mL/s et cb est la concentration de la base en mmol/L. À 100 mmol/L, on commence à 2 mL versés. Après 8 s, on atteint 10 mL, soit la demi-équivalence. À 200 mmol/L, on commence à 1 mL et il suffit de 4 s pour atteindre 5 mL. L’approximation de Henderson-Hasselbalch avec les quantités stœchiométriques donne pH voisin du pKa dans les deux cas. Ne pas extrapoler aux extrémités du dosage.
@animation
modele: libre
titre: Zone tampon du dosage
duree: 8
param: pka ; 4.5 ; 5.5 ; 0.01 ; 4.76
param: cb ; 100 ; 200 ; 10 ; 100 ; mmol/L
relation: ve ; 2000/cb
relation: part ; 0.1+t/ve
mesure: ph ; pka+log(part/(1-part))
point: A ; 0 ; 0
point: B ; 6 ; 0
segment: A ; B
point: M ; 6*part ; 0.6
repere: 0.4*2000/cb
@fin
:::
