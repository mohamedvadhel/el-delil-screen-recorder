---
id: 7d-logarithmes-3
titre: Fonctions logarithmes 3 · Logarithme de base a et logarithme décimal
chapitre: Fonctions logarithmes
niveau: 7e D (sciences de la nature)
---

::: definition 1 Logarithme de base a
Soit $a$ un réel strictement positif et **différent de $1$**. La fonction **logarithme de base $a$** est définie sur $]0 ; +\infty[$ par :
$$ \log_a x = \frac{\ln x}{\ln a} $$
@pause
On a $\log_a 1 = 0$ et $\log_a a = 1$. Le logarithme népérien est le logarithme de base $e$ : $\log_e = \ln$.
:::

::: propriete 1 Mêmes règles de calcul
Pour $x > 0$, $y > 0$ et $n$ entier relatif :
$$
\log_a(xy) &= \log_a x + \log_a y \qquad \log_a\left(\frac{x}{y}\right) = \log_a x - \log_a y \\
\log_a(x^n) &= n\log_a x \qquad \log_a(a^n) = n
$$
@pause
Ces formules viennent de celles de $\ln$, divisées par le nombre $\ln a$.
:::

::: propriete 2 Dérivée et variations
$\log_a$ est dérivable sur $]0 ; +\infty[$ et $\left(\log_a\right)'(x) = \dfrac{1}{x\ln a}$.
- Si $a > 1$, $\ln a > 0$ : $\log_a$ est **strictement croissante**.
- Si $0 < a < 1$, $\ln a < 0$ : $\log_a$ est **strictement décroissante**.
:::

::: etape A1 Toutes les courbes passent par deux points
On trace $y = \log_a x$ pour une base $a$ que l'on choisit. Toutes ces courbes passent par $(1 ; 0)$, et chacune passe par le point $A(a ; 1)$.
@pause
Plus la base est grande, plus la courbe est « écrasée » : $\log_a x = \dfrac{1}{\ln a} \times \ln x$, c'est la courbe de $\ln$ dilatée verticalement.
> prof: La pause tombe quand le point mobile atteint x = a : la mesure vaut alors 1, quelle que soit la base. Comparer a = 2 et a = 10.
@animation
modele: libre
titre: Logarithmes de base a
variable: x ; 0.25 ; 10.25 ; Abscisse de M
param: a ; 2 ; 10 ; 1 ; 10
ligne: -0.2 ; 0 ; 10.5 ; 0
ligne: 0 ; -2.2 ; 0 ; 3.5
relation: la ; ln(a)
ligne: 0.25 ; -1.386/la ; 0.5 ; -0.6931/la ; 0.75 ; -0.2877/la ; 1 ; 0/la ; 1.5 ; 0.4055/la ; 2 ; 0.6931/la ; 3 ; 1.099/la ; 4 ; 1.386/la ; 5 ; 1.609/la ; 6 ; 1.792/la ; 7 ; 1.946/la ; 8 ; 2.079/la ; 9 ; 2.197/la ; 10 ; 2.303/la
ligne: 0 ; 1 ; 10.5 ; 1
ligne: a-0.15 ; 0.85 ; a+0.15 ; 1.15 ; a ; 1 ; a-0.15 ; 1.15 ; a+0.15 ; 0.85
relation: x ; t
point: M ; x ; ln(x)/la
mesure: loga ; ln(x)/la
notation: \log_a x
repere: a
@fin
:::

::: definition 2 Logarithme décimal
Le logarithme de base $10$ est le **logarithme décimal**, noté $\log$ :
$$ \log x = \frac{\ln x}{\ln 10} \qquad \log(10^n) = n $$
@pause
$\log 1\,000 = 3$, $\log 0{,}01 = -2$. Le logarithme décimal compte, à peu près, le **nombre de chiffres** : si $10^{n} \le x < 10^{n+1}$, alors $n \le \log x < n + 1$ et l'entier $x$ a $n + 1$ chiffres.
:::

::: exemple 1 Le pH d'une solution
En chimie, $\text{pH} = -\log\left[\text{H}_3\text{O}^+\right]$, la concentration étant en mol/L.
@pause
Si $\left[\text{H}_3\text{O}^+\right] = 2{,}5 \times 10^{-4}$ mol/L, alors $\text{pH} = -\log(2{,}5) + 4 \approx 3{,}6$.
@pause
Diviser la concentration par $10$ augmente le pH de $1$ : $\log$ transforme les **multiplications** en **additions**.
:::

::: methode 1 Trouver un rang avec un logarithme
Pour résoudre $q^n > b$ (ou $< b$) avec $n$ entier, $q > 0$ et $b > 0$, on applique $\ln$, qui est croissante :
$$ q^n > b \iff n\ln q > \ln b $$
@pause
On divise ensuite par $\ln q$, en **changeant le sens** de l'inégalité si $\ln q < 0$, c'est-à-dire si $0 < q < 1$.
:::

::: exemple 2 La balle s'arrête-t-elle ?
Au chapitre des suites, la balle remontait à $h_n = 2 \times 0{,}8^n$ mètres. À partir de quel rebond remonte-t-elle à moins de $10$ cm ?
@pause
$$ 2 \times 0{,}8^n < 0{,}1 \iff 0{,}8^n < 0{,}05 \iff n\ln 0{,}8 < \ln 0{,}05 $$
@pause
$\ln 0{,}8 < 0$, donc $n > \dfrac{\ln 0{,}05}{\ln 0{,}8} \approx 13{,}4$ : à partir du **14e rebond**.
:::

::: conclusion À retenir
- $\log_a x = \dfrac{\ln x}{\ln a}$ pour $a > 0$, $a \ne 1$ ; $\log_a 1 = 0$, $\log_a a = 1$.
- Mêmes règles de calcul que $\ln$ ; croissante si $a > 1$, décroissante si $0 < a < 1$.
- $\log = \log_{10}$ et $\log(10^n) = n$ ; il sert pour le pH, les décibels et les ordres de grandeur.
- Pour $q^n > b$ : $n\ln q > \ln b$, et on change le sens si $\ln q < 0$.
:::

::: question 1 Calculs en base 10 et en base 2
Calculer sans calculatrice :
1. $\log 0{,}001 + \log 10^5$
2. $\log_2 32 - \log_2 \dfrac{1}{8}$
3. $\log_3 \sqrt{3}$
:::

::: etape 1.1 Correction
1. $\log 10^{-3} + \log 10^5 = -3 + 5 = 2$.
@pause
2. $\log_2 2^5 - \log_2 2^{-3} = 5 - (-3) = 8$.
@pause
3. $\log_3 3^{1/2} = \dfrac{\ln 3^{1/2}}{\ln 3} = \dfrac{1}{2}$.
:::

::: conclusion 1
Les résultats sont $2$, $8$ et $\dfrac{1}{2}$.
:::

::: question 2 Une équation en base 10
Résoudre $\log(x + 3) + \log x = 1$.
:::

::: etape 2.1 Correction
Conditions : $x > 0$. Puis $\log\left(x(x + 3)\right) = \log 10 \iff x^2 + 3x - 10 = 0$.
@pause
$\Delta = 9 + 40 = 49$, d'où $x = 2$ ou $x = -5$. Seul $2$ vérifie $x > 0$.
:::

::: conclusion 2
$S = \{2\}$.
:::

::: question 3 Un placement
Un capital de $100\,000$ MRU est placé à $5\,\%$ par an, à intérêts composés. Au bout de combien d'années dépassera-t-il $200\,000$ MRU ?
:::

::: etape 3.1 Correction
Au bout de $n$ années, le capital vaut $100\,000 \times 1{,}05^n$ (suite géométrique de raison $1{,}05$).
@pause
$$ 100\,000 \times 1{,}05^n > 200\,000 \iff 1{,}05^n > 2 \iff n\ln 1{,}05 > \ln 2 $$
@pause
$\ln 1{,}05 > 0$, donc $n > \dfrac{\ln 2}{\ln 1{,}05} \approx 14{,}2$.
:::

::: conclusion 3
Le capital dépasse $200\,000$ MRU à partir de la 15e année.
:::

::: question 4 Décibels
Le niveau sonore d'un son d'intensité $I$ est $L = 10\log\dfrac{I}{I_0}$ décibels, où $I_0$ est une intensité de référence. De combien de décibels le niveau augmente-t-il quand l'intensité est multipliée par $100$ ?
:::

::: etape 4.1 Correction
$$ 10\log\frac{100\,I}{I_0} = 10\left(\log 100 + \log\frac{I}{I_0}\right) = 20 + L $$
:::

::: conclusion 4
Le niveau augmente de $20$ décibels.
:::
