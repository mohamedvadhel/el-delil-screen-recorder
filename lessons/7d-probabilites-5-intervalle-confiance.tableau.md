---
id: 7d-probabilites-5
titre: Probabilités et échantillonnage 5 · Intervalle de confiance et estimation
chapitre: Probabilités et échantillonnage
niveau: 7e D (sciences de la nature)
---

::: rappel Fluctuation et estimation
Au cours précédent, on **connaissait** la proportion $p$ et on prévoyait où tomberait la fréquence $f$ d'un échantillon.
@pause
En pratique, c'est souvent l'inverse : on **observe** $f$ sur un échantillon (un sondage, une enquête) et on veut **estimer** la proportion $p$ inconnue dans toute la population.
:::

::: theoreme 1 Intervalle de confiance au niveau 95 %
On observe une fréquence $f$ sur un échantillon de taille $n$, avec $n \ge 25$ et $0{,}2 \le f \le 0{,}8$. L'intervalle
$$ \left[f - \frac{1}{\sqrt{n}} ; f + \frac{1}{\sqrt{n}}\right] $$
est un **intervalle de confiance** de la proportion $p$ au niveau de confiance $0{,}95$.
@pause
Interprétation : si l'on répétait l'enquête un grand nombre de fois, environ $95\,\%$ des intervalles obtenus contiendraient la vraie proportion $p$.
@pause
Ce n'est pas « $p$ a $95\,\%$ de chances d'être dans cet intervalle » : $p$ est un nombre fixe, c'est l'intervalle qui change d'un échantillon à l'autre.
:::

::: propriete 1 Précision et taille de l'échantillon
L'amplitude de l'intervalle de confiance vaut $\dfrac{2}{\sqrt{n}}$ : elle ne dépend que de $n$.
@pause
Pour obtenir une amplitude au plus égale à $a$, il faut :
$$ \frac{2}{\sqrt{n}} \le a \iff n \ge \frac{4}{a^2} $$
@pause
Pour être **deux fois plus précis**, il faut un échantillon **quatre fois plus grand**.
:::

::: etape A1 Le prix de la précision
La courbe donne l'amplitude $\dfrac{2}{\sqrt{n}}$ de l'intervalle de confiance selon la taille $n$ de l'échantillon, lue en centaines d'individus (le dessin est agrandi deux fois en hauteur).
@pause
L'amplitude diminue vite au début, puis de plus en plus lentement : chaque gain de précision coûte de plus en plus cher.
> prof: La pause tombe sur n = 400, où l'amplitude vaut 0,1, soit une précision de ± 5 points. Pour ± 2 points, il faut aller jusqu'à n = 2 500.
@animation
modele: libre
titre: Précision d'un sondage
variable: n ; 25 ; 1600 ; Taille de l'échantillon
ligne: -0.3 ; 0 ; 16.5 ; 0
ligne: 0 ; -0.4 ; 0 ; 8.6
ligne: 0.25 ; 8 ; 0.5 ; 5.66 ; 1 ; 4 ; 2 ; 2.82 ; 3 ; 2.3 ; 4 ; 2 ; 6 ; 1.632 ; 8 ; 1.414 ; 10 ; 1.264 ; 12 ; 1.154 ; 14 ; 1.07 ; 16 ; 1
relation: x ; t/100
point: M ; x ; 4/sqrt(x)
point: H ; x ; 0
segment: H ; M
mesure: amplitude ; 2/sqrt(100*x)
notation: \frac{2}{\sqrt{n}}
repere: 400
@fin
:::

::: etape A2 Estimer une proportion par l'expérience
On tire des points au hasard dans un carré de côté $1$. La proportion de points qui tombent dans le quart de disque est une **estimation** de son aire, $\dfrac{\pi}{4}$.
@pause
La courbe suit l'estimation $\dfrac{4k}{N}$ de $\pi$ : elle fluctue, puis se rapproche de $\pi$ quand le nombre de points augmente.
> prof: Après 100 points, l'intervalle de confiance de la proportion a une amplitude de 0,2 : l'estimation de π est encore grossière. Changer de série pour voir une autre estimation.
@animation
modele: montecarlo | serie=1
@fin
:::

::: methode 1 Interpréter un sondage
1. Vérifier les conditions : $n \ge 25$ et $0{,}2 \le f \le 0{,}8$.
2. Calculer $\dfrac{1}{\sqrt{n}}$ et écrire l'intervalle de confiance.
3. Conclure avec prudence : si l'intervalle contient une valeur critique (par exemple $0{,}5$ pour une majorité), le sondage **ne permet pas** de trancher.
:::

::: exemple 1 Deux groupes à comparer
Si les intervalles de confiance de deux proportions sont **disjoints**, on considère que les deux proportions sont **différentes**, au niveau de confiance $0{,}95$.
@pause
S'ils se chevauchent, on ne peut pas conclure qu'elles sont différentes.
:::

::: conclusion À retenir
- Intervalle de confiance au niveau $0{,}95$ : $\left[f - \dfrac{1}{\sqrt{n}} ; f + \dfrac{1}{\sqrt{n}}\right]$, pour $n \ge 25$ et $0{,}2 \le f \le 0{,}8$.
- Environ $95\,\%$ des intervalles ainsi construits contiennent la vraie proportion.
- Amplitude $\dfrac{2}{\sqrt{n}}$ ; pour une amplitude $a$, il faut $n \ge \dfrac{4}{a^2}$.
- Intervalles disjoints : proportions différentes ; intervalles qui se chevauchent : on ne conclut pas.
:::

::: question 1 Un sondage
Sur $1\,000$ personnes interrogées au hasard, $540$ approuvent un projet.
1. Donner un intervalle de confiance de la proportion de la population qui approuve le projet.
2. Peut-on dire qu'une majorité de la population l'approuve ?
:::

::: etape 1.1 Correction
1. $f = 0{,}54$ et $n = 1\,000$ : les conditions sont vérifiées. $\dfrac{1}{\sqrt{1\,000}} \approx 0{,}032$.
@pause
L'intervalle est environ $[0{,}508 ; 0{,}572]$.
@pause
2. Tout l'intervalle est au-dessus de $0{,}5$.
:::

::: conclusion 1
L'intervalle de confiance est $[0{,}508 ; 0{,}572]$ : au niveau de confiance $0{,}95$, une majorité de la population approuve le projet.
:::

::: question 2 Une élection serrée
Un sondage auprès de $400$ électeurs donne $52\,\%$ des voix au candidat A. Peut-on prédire sa victoire ?
:::

::: etape 2.1 Correction
$\dfrac{1}{\sqrt{400}} = 0{,}05$, donc l'intervalle de confiance est $[0{,}47 ; 0{,}57]$.
@pause
Il contient $0{,}5$ : la vraie proportion peut être inférieure à $50\,\%$.
:::

::: conclusion 2
Le sondage ne permet pas de prédire la victoire de A : il faudrait un échantillon plus grand.
:::

::: question 3 Taille d'un sondage
Un institut veut connaître une proportion à $\pm 2$ points près, c'est-à-dire avec un intervalle de confiance d'amplitude $0{,}04$. Combien de personnes doit-il interroger ?
:::

::: etape 3.1 Correction
$$ \frac{2}{\sqrt{n}} \le 0{,}04 \iff \sqrt{n} \ge 50 \iff n \ge 2\,500 $$
:::

::: conclusion 3
Il faut interroger au moins $2\,500$ personnes.
:::

::: question 4 Un essai médical
On compare deux groupes de $400$ personnes. Dans le groupe qui a reçu un traitement, $60$ personnes sont tombées malades ; dans le groupe qui ne l'a pas reçu, $110$. Le traitement a-t-il un effet ?
:::

::: etape 4.1 Correction
Groupe traité : $f_1 = \dfrac{60}{400} = 0{,}15$. Comme $f_1 < 0{,}2$, on utilise la même formule à titre indicatif : $[0{,}10 ; 0{,}20]$.
@pause
Groupe non traité : $f_2 = \dfrac{110}{400} = 0{,}275$, intervalle $[0{,}225 ; 0{,}325]$.
@pause
Les deux intervalles sont disjoints : $0{,}20 < 0{,}225$.
> prof: Faire remarquer que f₁ est hors de la condition 0,2 ≤ f ≤ 0,8 : le résultat est une indication, pas une preuve rigoureuse. C'est l'occasion de rappeler pourquoi ces conditions existent.
:::

::: conclusion 4
Les proportions de malades sont différentes au niveau $0{,}95$ : le traitement semble réduire le risque de tomber malade.
:::
