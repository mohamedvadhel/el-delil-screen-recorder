---
id: 7d-probabilites-3
titre: Probabilités et échantillonnage 3 · Lois continues
chapitre: Probabilités et échantillonnage
niveau: 7e D (sciences de la nature)
---

::: etape A1 Un temps d'attente
Un bus passe toutes les $15$ minutes. Un voyageur arrive à l'arrêt à un instant quelconque. Son temps d'attente $X$ peut prendre **n'importe quelle valeur** de $[0 ; 15]$.
@pause
On ne peut plus lister les valeurs une à une : la probabilité de chaque valeur exacte est nulle. On mesure plutôt des probabilités d'**intervalles**, par exemple $P(X \le 5) = \dfrac{5}{15} = \dfrac{1}{3}$.
:::

::: definition 1 Densité de probabilité
Une **densité** sur un intervalle $I$ est une fonction $f$ continue (sauf éventuellement en quelques points), **positive** sur $I$, et telle que l'aire totale sous sa courbe vaut $1$ :
$$ \int_I f(x)\,dx = 1 $$
@pause
Une variable aléatoire $X$ de densité $f$ vérifie, pour $[a ; b] \subset I$ :
$$ P(a \le X \le b) = \int_a^b f(x)\,dx $$
@pause
En particulier $P(X = a) = 0$, donc $P(a \le X \le b) = P(a < X < b)$ : les inégalités larges ou strictes donnent le même résultat.
:::

::: definition 2 Loi uniforme
$X$ suit la **loi uniforme** sur $[a ; b]$ si sa densité est constante : $f(x) = \dfrac{1}{b - a}$ sur $[a ; b]$.
@pause
Pour $[c ; d] \subset [a ; b]$ :
$$ P(c \le X \le d) = \frac{d - c}{b - a} \qquad E(X) = \frac{a + b}{2} $$
:::

::: etape A2 La loi uniforme sur [0 ; 10]
La densité vaut $0{,}1$ sur $[0 ; 10]$. La courbe donne $P(a \le X \le x)$ quand la borne mobile $x$ avance : elle croît **linéairement**.
> prof: Avec a = 2, la pause tombe en x = 7 : P(2 ≤ X ≤ 7) = 5 × 0,1 = 50 %. Déplacer a pour changer la borne de départ.
@animation
modele: uniforme | a=2
@fin
:::

::: definition 3 Loi exponentielle
Soit $\lambda > 0$. $X$ suit la **loi exponentielle** de paramètre $\lambda$ si sa densité sur $[0 ; +\infty[$ est :
$$ f(x) = \lambda e^{-\lambda x} $$
@pause
Pour $t \ge 0$ :
$$ P(X \le t) &= \int_0^t \lambda e^{-\lambda x}\,dx = \Big[-e^{-\lambda x}\Big]_0^t = 1 - e^{-\lambda t} \\ P(X > t) &= 1 - P(X \le t) = e^{-\lambda t} $$
@pause
Son espérance vaut $E(X) = \dfrac{1}{\lambda}$. Elle modélise des **durées de vie** sans vieillissement : composants électroniques, désintégration d'un noyau.
:::

::: etape A3 La densité exponentielle
On trace la densité $f(x) = \lambda e^{-\lambda x}$. La mesure donne l'aire sous la courbe entre $0$ et la borne mobile $t$, c'est-à-dire $P(X \le t) = 1 - e^{-\lambda t}$.
@pause
Plus $\lambda$ est grand, plus la courbe part haut et plus elle descend vite : les durées sont plus courtes.
> prof: La pause tombe en t = 1/λ, l'espérance : la probabilité vaut alors 1 − e⁻¹ ≈ 63 %, quelle que soit la valeur de λ.
@animation
modele: libre
titre: Loi exponentielle
variable: t ; 0 ; 4 ; Borne t
param: l ; 0.5 ; 2 ; 0.25 ; 1
notation: l ; \lambda
ligne: -0.15 ; 0 ; 6.45 ; 0
ligne: 0 ; -0.15 ; 0 ; 3.3
relation: g ; 1.5*l
ligne: 0 ; g*exp(-0*l) ; 0.375 ; g*exp(-0.25*l) ; 0.75 ; g*exp(-0.5*l) ; 1.125 ; g*exp(-0.75*l) ; 1.5 ; g*exp(-1*l) ; 1.875 ; g*exp(-1.25*l) ; 2.25 ; g*exp(-1.5*l) ; 2.625 ; g*exp(-1.75*l) ; 3 ; g*exp(-2*l)
ligne: 3 ; g*exp(-2*l) ; 3.75 ; g*exp(-2.5*l) ; 4.5 ; g*exp(-3*l) ; 5.25 ; g*exp(-3.5*l) ; 6 ; g*exp(-4*l)
point: M ; 1.5*t ; 1.5*l*exp(-l*t)
point: H ; 1.5*t ; 0
segment: H ; M
mesure: proba ; 1-exp(-l*t)
notation: P(X \le t)
repere: 1/l
@fin
:::

::: propriete 1 Absence de mémoire
Si $X$ suit une loi exponentielle, pour tous $s \ge 0$ et $t \ge 0$ :
$$ P_{X > s}(X > s + t) = P(X > t) $$
@pause
Un composant qui a déjà fonctionné $s$ heures a la **même** probabilité de tenir encore $t$ heures qu'un composant neuf.
:::

::: conclusion À retenir
- Une densité est positive et d'intégrale $1$ ; $P(a \le X \le b) = \displaystyle\int_a^b f(x)\,dx$ et $P(X = a) = 0$.
- Loi uniforme sur $[a ; b]$ : $P(c \le X \le d) = \dfrac{d - c}{b - a}$, $E(X) = \dfrac{a + b}{2}$.
- Loi exponentielle : $P(X \le t) = 1 - e^{-\lambda t}$, $P(X > t) = e^{-\lambda t}$, $E(X) = \dfrac{1}{\lambda}$.
- La loi exponentielle est sans mémoire.
:::

::: question 1 Attendre le bus
Le temps d'attente $X$ (en minutes) suit la loi uniforme sur $[0 ; 15]$.
1. Calculer $P(X \le 5)$ et $P(5 \le X \le 12)$.
2. Quel est le temps d'attente moyen ?
:::

::: etape 1.1 Correction
1. $P(X \le 5) = \dfrac{5 - 0}{15} = \dfrac{1}{3}$ et $P(5 \le X \le 12) = \dfrac{12 - 5}{15} = \dfrac{7}{15}$.
@pause
2. $E(X) = \dfrac{0 + 15}{2} = 7{,}5$ minutes.
:::

::: conclusion 1
$P(X \le 5) = \dfrac{1}{3}$, $P(5 \le X \le 12) = \dfrac{7}{15}$, et on attend en moyenne $7{,}5$ minutes.
:::

::: question 2 Trouver une densité
Soit $f(x) = kx$ sur $[0 ; 2]$.
1. Déterminer $k$ pour que $f$ soit une densité.
2. Calculer $P(X \le 1)$.
:::

::: etape 2.1 Correction
1. Il faut $k \ge 0$ et $\displaystyle\int_0^2 kx\,dx = \left[\frac{kx^2}{2}\right]_0^2 = 2k = 1$, donc $k = \dfrac{1}{2}$.
@pause
2. $P(X \le 1) = \displaystyle\int_0^1 \frac{x}{2}\,dx = \left[\frac{x^2}{4}\right]_0^1 = \frac{1}{4}$.
:::

::: conclusion 2
$k = \dfrac{1}{2}$ et $P(X \le 1) = \dfrac{1}{4}$.
:::

::: question 3 Durée de vie d'une lampe
La durée de vie $X$ d'une lampe, en heures, suit la loi exponentielle de paramètre $\lambda = 0{,}0005$.
1. Calculer la probabilité qu'elle dure plus de $2\,000$ heures.
2. Calculer la probabilité qu'elle tombe en panne avant $1\,000$ heures.
3. Quelle est sa durée de vie moyenne ?
:::

::: etape 3.1 Correction
1. $P(X > 2\,000) = e^{-0{,}0005 \times 2\,000} = e^{-1} \approx 0{,}368$.
@pause
2. $P(X \le 1\,000) = 1 - e^{-0{,}5} \approx 0{,}393$.
@pause
3. $E(X) = \dfrac{1}{0{,}0005} = 2\,000$ heures.
:::

::: conclusion 3
$P(X > 2\,000) \approx 0{,}368$, $P(X \le 1\,000) \approx 0{,}393$ et la durée de vie moyenne est de $2\,000$ heures.
:::

::: question 4 Démontrer l'absence de mémoire
$X$ suit la loi exponentielle de paramètre $\lambda$. Montrer que $P_{X > s}(X > s + t) = P(X > t)$ pour $s, t \ge 0$.
:::

::: etape 4.1 Correction
L'événement $\{X > s + t\}$ est inclus dans $\{X > s\}$, donc leur intersection est $\{X > s + t\}$ :
$$ P_{X > s}(X > s + t) = \frac{P(X > s + t)}{P(X > s)} = \frac{e^{-\lambda(s + t)}}{e^{-\lambda s}} = e^{-\lambda t} $$
@pause
Et $e^{-\lambda t} = P(X > t)$.
:::

::: conclusion 4
$P_{X > s}(X > s + t) = e^{-\lambda t} = P(X > t)$ : la loi exponentielle est sans mémoire.
:::
