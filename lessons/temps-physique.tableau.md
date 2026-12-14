---
id: temps-physique
titre: Six façons de mesurer le temps en physique
niveau: Secondaire
chapitre: Période, constante de temps, retard et demi-vie
---

::: etape 1 Ressort horizontal
Si on quadruple la masse, la période est-elle multipliée par quatre ?
> prof: Partir de 0,5 kg et 20 N/m. La période propre vaut environ 0,99 s. Régler la masse à 2 kg, la période double. Lire les temps sur l’axe, car sa graduation change. Ajouter ensuite de l’amortissement pour observer la diminution de l’amplitude.
@animation
modele: ressort | m=0.5 ; k=20 ; h=0 ; x0=5
@fin
:::

::: etape 2 Pendule simple
L’angle initial a-t-il une influence sur la durée d’un aller-retour ?
> prof: Garder la longueur à 1 m. Commencer à 5° puis tirer le pendule à 70° au départ. La période réelle augmente. Le repère T₀ reste proche de 2,01 s car il correspond à l’approximation des petits angles.
@animation
modele: pendule | L=1 ; th0=5 ; h=0
@fin
:::

::: etape 3 Chute avec frottement
Lorsque la courbe de vitesse devient presque horizontale, le mobile est-il à l’arrêt ?
> prof: La vitesse limite vaut 4,9 m/s et la constante de temps vaut 0,5 s. Doubler le coefficient k à masse constante. Les deux valeurs sont divisées par deux. La résistance est proportionnelle à la vitesse.
@animation
modele: chute | m=0.1 ; k=0.2
@fin
:::

::: etape 4 Charge d’un condensateur
À quel instant la tension atteint-elle environ 63 % de la tension du générateur ?
> prof: Avec R = 1 kΩ et C = 100 µF, la constante de temps vaut 0,1 s. On lit environ 3,79 V à cet instant. Doubler R et repérer la même tension à 0,2 s. La tension finale reste 6 V.
@animation
modele: rc | E=6 ; R=1 ; C=100
@fin
:::

::: etape 5 Retard d’une onde
À quelle date le point M commence-t-il à reproduire le mouvement de la source S ?
> prof: Le retard vaut 0,6 s. Doubler la célérité à distance fixe donne 0,3 s. Modifier ensuite seulement la longueur d’onde pour distinguer retard et période.
@animation
modele: onde | lambda=0.4 ; v=1 ; A=2 ; d=0.6
@fin
:::

::: etape 6 Demi-vie
Sur 100 noyaux initiaux, combien en reste-t-il en moyenne au bout de deux demi-vies ?
> prof: Pour une demi-vie de 10 s, la courbe théorique donne 50 à 10 s puis 25 à 20 s. Le nombre de noyaux encore présents dans cet échantillon simulé peut différer de la moyenne. Faire varier la demi-vie puis comparer les dates pour une même fraction.
@animation
modele: radioactivite | t12=10
@fin
:::
