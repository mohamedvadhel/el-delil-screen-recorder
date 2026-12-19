---
id: 7d-exponentielles-3
titre: Fonctions exponentielles 3 · Exponentielle de base a et puissances réelles
chapitre: Fonctions exponentielles
niveau: 7e D (sciences de la nature)
---

::: rappel Une écriture à prolonger
Pour $a > 0$ et $n$ entier, $\ln(a^n) = n\ln a$, donc $a^n = e^{n\ln a}$.
@pause
Le membre de droite a un sens pour **n'importe quel réel** à la place de $n$ : on s'en sert pour définir $a^x$.
:::

::: definition 1 Exponentielle de base a
Soit $a > 0$. Pour tout réel $x$ :
$$ a^x = e^{x\ln a} $$
La fonction $x \mapsto a^x$ est l'**exponentielle de base $a$**. On a $a^0 = 1$, $a^1 = a$, et $\ln(a^x) = x\ln a$.
@pause
Avec $a = e$, on retrouve $e^x$. Avec $a = 10$, on obtient $10^x$, réciproque du logarithme décimal.
:::

::: propriete 1 Règles de calcul
Pour $a > 0$, $b > 0$ et tous réels $x$ et $y$ :
$$
a^{x + y} &= a^x \, a^y \qquad a^{-x} = \frac{1}{a^x} \qquad a^{x - y} = \frac{a^x}{a^y} \\
\left(a^x\right)^y &= a^{xy} \qquad (ab)^x = a^x\,b^x
$$
@pause
Ce sont les règles des puissances entières, prolongées aux exposants réels. Par exemple $4^{1/2} = e^{\frac{1}{2}\ln 4} = e^{\ln 2} = 2 = \sqrt{4}$.
:::

::: propriete 2 Dérivée et variations
$x \mapsto a^x$ est dérivable sur $\R$ et $\left(a^x\right)' = \ln a \times a^x$.
- Si $a > 1$, $\ln a > 0$ : la fonction est **strictement croissante**, de $0$ à $+\infty$.
- Si $0 < a < 1$, $\ln a < 0$ : elle est **strictement décroissante**, de $+\infty$ à $0$.
- Si $a = 1$, elle est constante égale à $1$.
@pause
Pour $a \ne 1$, $x \mapsto a^x$ est la réciproque de $\log_a$.
:::

::: etape A1 Toutes les courbes passent par (0 ; 1)
On trace $y = a^x$ pour une base $a$ que l'on choisit. Toutes ces courbes passent par $(0 ; 1)$, et chacune passe par le point $A(1 ; a)$.
@pause
Pour $a > 1$, la courbe monte ; pour $a < 1$, elle descend ; pour $a = 1$, elle est horizontale.
> prof: La pause tombe en x = 1 : la mesure vaut alors a. Passer de a = 2 à a = 0,5 : les deux courbes sont symétriques par rapport à l'axe des ordonnées, car 0,5^x = 2^(−x).
@animation
modele: libre
titre: Exponentielles de base a
variable: x ; -2 ; 2.5 ; Abscisse de M
param: a ; 0.5 ; 3 ; 0.5 ; 2
ligne: -2.3 ; 0 ; 2.8 ; 0
ligne: 0 ; -0.3 ; 0 ; 6
relation: la ; ln(a)
ligne: -2 ; exp(-2*la) ; -1.5 ; exp(-1.5*la) ; -1 ; exp(-1*la) ; -0.5 ; exp(-0.5*la) ; 0 ; 1 ; 0.5 ; exp(0.5*la) ; 1 ; a ; 1.5 ; exp(1.5*la) ; 2 ; exp(2*la) ; 2.5 ; exp(2.5*la)
ligne: 0.85 ; a-0.15 ; 1.15 ; a+0.15 ; 1 ; a ; 0.85 ; a+0.15 ; 1.15 ; a-0.15
relation: x ; t
point: M ; x ; exp(x*la)
mesure: ax ; exp(x*la)
notation: a^x
repere: 1
@fin
:::

::: definition 2 Puissances réelles d'un réel positif
Pour $x > 0$ et $\alpha$ réel, $x^\alpha = e^{\alpha\ln x}$. La fonction $x \mapsto x^\alpha$ est dérivable sur $]0 ; +\infty[$ et :
$$ \left(x^\alpha\right)' = \alpha\,x^{\alpha - 1} $$
@pause
On retrouve les cas connus : $x^{1/2} = \sqrt{x}$, $x^{-1} = \dfrac{1}{x}$.
:::

::: theoreme 1 Croissances comparées
Pour $\alpha > 0$ :
$$ \lim_{x \to +\infty} \frac{\ln x}{x^\alpha} = 0 \qquad \lim_{x \to +\infty} \frac{e^x}{x^\alpha} = +\infty $$
@pause
En $+\infty$, on retient l'ordre : **le logarithme est battu par les puissances, qui sont battues par l'exponentielle**.
:::

::: exemple 1 Décroissance radioactive
Le nombre de noyaux de carbone 14 restant après $t$ années est $N(t) = N_0 \times 2^{-t/T}$, où $T = 5\,730$ ans est la demi-vie.
@pause
Après $T$ ans, $N(T) = \dfrac{N_0}{2}$ : la moitié des noyaux a disparu. Après $2T$ ans, il en reste le quart.
@pause
$2^{-t/T} = e^{-\frac{\ln 2}{T}t}$ : c'est aussi une exponentielle de base $e$, qu'on retrouvera avec les équations différentielles.
:::

::: conclusion À retenir
- $a^x = e^{x\ln a}$ pour $a > 0$ ; mêmes règles que les puissances entières.
- $\left(a^x\right)' = \ln a \times a^x$ : croissante si $a > 1$, décroissante si $0 < a < 1$.
- $x^\alpha = e^{\alpha\ln x}$ pour $x > 0$, et $\left(x^\alpha\right)' = \alpha x^{\alpha - 1}$.
- En $+\infty$ : $\ln x \ll x^\alpha \ll e^x$.
:::

::: question 1 Calculs avec des puissances réelles
Simplifier :
1. $2^{x + 3} \times 2^{-x}$
2. $\dfrac{9^x}{3^x}$
3. $8^{2/3}$
:::

::: etape 1.1 Correction
1. $2^{x + 3 - x} = 2^3 = 8$.
@pause
2. $9^x = \left(3^2\right)^x = 3^{2x}$, donc $\dfrac{9^x}{3^x} = 3^{2x - x} = 3^x$.
@pause
3. $8^{2/3} = \left(2^3\right)^{2/3} = 2^2 = 4$.
:::

::: conclusion 1
Les résultats sont $8$, $3^x$ et $4$.
:::

::: question 2 Équations et inéquations
Résoudre :
1. $3^{2x - 1} = 27$
2. $2^x = 5$
3. $0{,}5^x \ge 0{,}125$
:::

::: etape 2.1 Correction
1. $27 = 3^3$, donc $2x - 1 = 3$ et $x = 2$.
@pause
2. On prend le logarithme : $x\ln 2 = \ln 5$, donc $x = \dfrac{\ln 5}{\ln 2}$.
@pause
3. $0{,}125 = 0{,}5^3$. La fonction $x \mapsto 0{,}5^x$ est décroissante, donc $0{,}5^x \ge 0{,}5^3 \iff x \le 3$.
:::

::: conclusion 2
1. $x = 2$. 2. $x = \dfrac{\ln 5}{\ln 2} \approx 2{,}32$. 3. $S = ]-\infty ; 3]$.
:::

::: question 3 Dérivées
Calculer la dérivée de :
1. $f(x) = 2^x$ sur $\R$
2. $g(x) = x^{\sqrt{2}}$ sur $]0 ; +\infty[$
3. $h(x) = x^x$ sur $]0 ; +\infty[$
:::

::: etape 3.1 Correction
1. $f'(x) = \ln 2 \times 2^x$.
@pause
2. $g'(x) = \sqrt{2}\,x^{\sqrt{2} - 1}$.
@pause
3. $h(x) = e^{x\ln x}$, et $(x\ln x)' = \ln x + 1$, donc $h'(x) = (\ln x + 1)\,x^x$.
:::

::: conclusion 3
$f'(x) = \ln 2 \cdot 2^x$, $g'(x) = \sqrt{2}\,x^{\sqrt{2} - 1}$ et $h'(x) = (1 + \ln x)\,x^x$.
:::

::: question 4 Datation au carbone 14
Avec $N(t) = N_0 \times 2^{-t/5\,730}$ :
1. Quelle proportion des noyaux reste-t-il après $10\,000$ ans ?
2. Au bout de combien d'années n'en reste-t-il que $10\,\%$ ?
:::

::: etape 4.1 Correction
1. $\dfrac{N(10\,000)}{N_0} = 2^{-10\,000/5\,730} \approx 2^{-1{,}745} \approx 0{,}30$.
@pause
2. $2^{-t/5\,730} = 0{,}1 \iff -\dfrac{t}{5\,730}\ln 2 = \ln 0{,}1 = -\ln 10$.
@pause
$$ t = \frac{5\,730 \times \ln 10}{\ln 2} \approx 19\,000 $$
:::

::: conclusion 4
Il reste environ $30\,\%$ des noyaux après $10\,000$ ans, et $10\,\%$ au bout d'environ $19\,000$ ans.
:::
