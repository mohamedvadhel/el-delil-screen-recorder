---
id: physique-avancee
titre: De la force de Laplace aux interférences
niveau: Lycée
chapitre: Électromagnétisme, oscillations et ondes
---

::: etape 1 Sens de la force de Laplace
Un fil horizontal est parcouru par un courant I. Le champ tourne dans le plan du tableau. Quand la force est-elle nulle ? Quand est-elle dirigée vers nous ?
> prof: Le sens positif du courant est vers la droite. Le point dans un cercle indique une force sortante, la croix une force entrante. Glisser sur le cercle pour régler l’angle ou choisir Champ perpendiculaire. Pour 2 A, 20 cm et 0,3 T, on obtient 120 mN. Inverser I, puis B. Une seule inversion change le sens, deux inversions le rétablissent. Comparer à 180° et à 270°.
@animation
modele: laplace | I=2 ; L=20 ; B=0.3
@fin
:::

::: etape 2 Une barre sur deux rails
Une barre MN de 20 cm et de masse 200 g part du repos. Le générateur impose un courant de N vers M, le champ sort du tableau. Vers où va-t-elle accélérer ?
> prof: Masquer les forces puis révéler la flèche. Le champ est uniforme, le courant imposé et les frottements négligés. À une seconde, la force vaut 120 mN, la vitesse 0,6 m/s et le déplacement 0,3 m. Revenir au départ et tirer la pointe du courant vers le bas pour inverser le mouvement.
@animation
modele: rails | I=2 ; B=0.3
@fin
:::

::: etape 3 Oscillations libres amorties
On écarte la masse puis on la lâche sans vitesse initiale. Pourquoi les maxima successifs diminuent-ils ?
> prof: Comparer h = 0 et h = 1 en conservant un essai. L’énergie mécanique se dissipe. Pour le reste du cours, on garde la masse de 0,5 kg et la raideur de 20 N/m.
@animation
modele: ressort | m=0.5 ; k=20 ; x0=5 ; h=1
@fin
:::

::: etape 4 Oscillations entretenues
On applique une force sinusoïdale d’amplitude 0,4 N. Une fois le régime permanent établi, la masse suit-elle exactement la force ?
> prof: La flèche F représente l’excitation. Comparer sa direction à celle du déplacement x. À 1 Hz et pour h = 1 kg/s, l’amplitude vaut environ 6,36 cm et le retard de phase environ 88°. Essayer 0,5 Hz puis 1,5 Hz. Le régime transitoire est exclu.
@animation
modele: forcee | f=1 ; h=1
@fin
:::

::: etape 5 Résonance mécanique
La fréquence qui maximise l’amplitude est-elle égale à la fréquence propre du ressort ?
> prof: L’axe horizontal est maintenant la fréquence. Le dessin montre l’élongation maximale et la course totale 2A. Choisir Amplitude maximale puis conserver cet essai. Passer de h = 1 à h = 3 et retrouver le nouveau maximum. Il se déplace vers les basses fréquences et diminue.
@animation
modele: resonance | h=1
@fin
:::

::: etape 6 Résonance électrique
Un circuit RLC série est alimenté sous une tension sinusoïdale de 6 V efficaces. Si on double la résistance, la fréquence de résonance change-t-elle ?
> prof: Choisir Résonance et conserver cet essai. Avec 100 mH et 100 µF, la fréquence vaut environ 50,33 Hz. Passer de 20 à 40 Ω. L’intensité efficace maximale passe de 300 à 150 mA sans déplacement du pic. Modifier ensuite C et choisir de nouveau Résonance.
@animation
modele: rlc | R=20 ; L=100 ; C=100
@fin
:::

::: etape 7 Superposition de deux ondes
Deux ondes de même fréquence et de même amplitude se propagent dans le même sens. Peut-on les additionner et obtenir une onde nulle ?
> prof: Les deux tracés supérieurs représentent les ondes séparées et le troisième leur somme. Tirer le point du déphasage au milieu de sa piste pour atteindre 180°. L’onde résultante s’annule partout. À 0° ou 360° son amplitude vaut 2 cm. À 90° elle vaut environ 1,41 cm. Le graphique suit la somme à l’origine.
@animation
modele: interferences | phase=0
@fin
:::
