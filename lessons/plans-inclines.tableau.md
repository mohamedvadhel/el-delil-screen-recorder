---
id: plans-inclines
titre: Le solide va-t-il bouger ?
chapitre: Dynamique
niveau: Lycée
---

::: etape 1 Frottement et équilibre
L’axe est orienté vers le haut du plan. Conserve cet essai, puis augmente le coefficient de frottement à 0,6. Observe la position.
@animation
modele: plan | m=1 ; angle=30 ; mu=0.2 ; g=10
@fin
:::

::: etape 2 Deux masses reliées
Avec un fil idéal, la masse suspendue descend quand le solide monte. Que se passe-t-il si la masse suspendue passe de 1 kg à 0,5 kg ?
@animation
modele: poulie | m=1 ; m2=1 ; angle=30 ; mu=0 ; g=10
@fin
:::

::: etape 3 Oscillations
Le ressort est fixé en haut du plan. Sans frottement, comment la raideur change-t-elle la période ?
@animation
modele: planressort | m=1 ; k=40 ; angle=30 ; s0=4 ; g=10
@fin
:::
