---
id: 7d-exponentielles-1
titre: Fonctions exponentielles 1 · La fonction exponentielle
chapitre: Fonctions exponentielles
niveau: 7e D (sciences de la nature)
---

::: rappel Le logarithme est une bijection
$\ln$ est continue et strictement croissante sur $]0 ; +\infty[$, avec $\lim\limits_{x \to 0^+} \ln x = -\infty$ et $\lim\limits_{x \to +\infty} \ln x = +\infty$.
@pause
D'après le théorème de la bijection, $\ln$ est une bijection de $]0 ; +\infty[$ sur $\R$ : tout réel $y$ a un **unique** antécédent $x > 0$ tel que $\ln x = y$.
:::

::: definition 1 Fonction exponentielle
La **fonction exponentielle**, notée $\exp$, est la **réciproque** de $\ln$. Elle est définie sur $\R$ et à valeurs dans $]0 ; +\infty[$ :
$$ y = \exp(x) \iff x = \ln y \qquad (x \in \R,\; y > 0) $$
@pause
Pour tout réel $x$ et tout $y > 0$ :
$$ \ln\left(\exp(x)\right) = x \qquad \exp\left(\ln y\right) = y $$
@pause
$\exp(0) = 1$ car $\ln 1 = 0$, et $\exp(1) = e$ car $\ln e = 1$.
:::

::: definition 2 La notation e puissance x
Pour tout entier $n$, $\ln(e^n) = n\ln e = n$, donc $\exp(n) = e^n$. On étend cette écriture à tous les réels :
$$ \exp(x) = e^x $$
@pause
Ainsi $e^x > 0$ pour tout réel $x$ : **une exponentielle n'est jamais nulle ni négative**.
:::

::: theoreme 1 Propriétés algébriques
Pour tous réels $a$ et $b$ et tout entier relatif $n$ :
$$
e^{a + b} &= e^a \times e^b \qquad e^{-a} = \frac{1}{e^a} \\
e^{a - b} &= \frac{e^a}{e^b} \qquad \left(e^a\right)^n = e^{na}
$$
@pause
Preuve de la première : $\ln\left(e^a e^b\right) = \ln e^a + \ln e^b = a + b = \ln\left(e^{a + b}\right)$, et $\ln$ est injective.
:::

::: propriete 1 Dérivée et variations
$\exp$ est dérivable sur $\R$ et :
$$ \exp' = \exp \qquad \left(e^x\right)' = e^x $$
@pause
Preuve : par la dérivée de la réciproque, $\exp'(x) = \dfrac{1}{\ln'\left(e^x\right)} = \dfrac{1}{1/e^x} = e^x$.
@pause
Comme $e^x > 0$, $\exp$ est **strictement croissante** sur $\R$.
:::

::: etape A1 Exponentielle et logarithme sont symétriques
On trace les courbes de $\exp$ et de $\ln$ et la droite $y = x$. Le point $N(x ; e^x)$ parcourt la courbe de $\exp$, et $M(e^x ; x)$ celle de $\ln$.
@pause
Les deux courbes sont symétriques par rapport à la droite $y = x$, comme toute fonction et sa réciproque.
> prof: La pause tombe en x = 0 : N(0 ; 1) et M(1 ; 0). La lecture donne eˣ, qui reste toujours positif.
@animation
modele: libre
titre: Exponentielle et logarithme
variable: x ; -2 ; 1.6 ; Abscisse de N
ligne: -2.7 ; 0 ; 5.2 ; 0
ligne: 0 ; -2.7 ; 0 ; 5.2
ligne: -2.7 ; -2.7 ; 5 ; 5
ligne: -2.5 ; 0.0821 ; -2.13 ; 0.119 ; -1.75 ; 0.173 ; -1.38 ; 0.251 ; -1.01 ; 0.365 ; -0.636 ; 0.529 ; -0.264 ; 0.768 ; 0.109 ; 1.12 ; 0.482 ; 1.62 ; 0.855 ; 2.35 ; 1.23 ; 3.41 ; 1.6 ; 4.95
ligne: 0.0821 ; -2.5 ; 0.119 ; -2.13 ; 0.173 ; -1.75 ; 0.251 ; -1.38 ; 0.365 ; -1.01 ; 0.529 ; -0.636 ; 0.768 ; -0.264 ; 1.12 ; 0.109 ; 1.62 ; 0.482 ; 2.35 ; 0.855 ; 3.41 ; 1.23 ; 4.95 ; 1.6
relation: u ; t
point: N ; u ; exp(u)
point: M ; exp(u) ; u
segment: N ; M
mesure: expu ; exp(u)
notation: e^x
repere: 0
@fin
:::

::: propriete 2 Équations et inéquations
$\exp$ est strictement croissante, donc pour tous réels $a$ et $b$ :
$$ e^a = e^b \iff a = b \qquad e^a < e^b \iff a < b $$
@pause
Et pour $k > 0$ : $e^x = k \iff x = \ln k$. Si $k \le 0$, l'équation $e^x = k$ n'a **pas de solution**.
:::

::: exemple 1 Résoudre avec l'exponentielle
1. $e^{2x - 1} = 5 \iff 2x - 1 = \ln 5 \iff x = \dfrac{1 + \ln 5}{2}$.
@pause
2. $e^{x^2} = e^{4x - 3} \iff x^2 - 4x + 3 = 0 \iff x = 1$ ou $x = 3$.
@pause
3. $e^{3x} > 2 \iff 3x > \ln 2 \iff x > \dfrac{\ln 2}{3}$.
:::

::: exemple 2 Une équation du second degré en eˣ
Résoudre $e^{2x} - 3e^x + 2 = 0$.
@pause
On pose $X = e^x > 0$ : $X^2 - 3X + 2 = 0 \iff X = 1$ ou $X = 2$.
@pause
$e^x = 1 \iff x = 0$ et $e^x = 2 \iff x = \ln 2$. $S = \{0 ; \ln 2\}$.
:::

::: conclusion À retenir
- $\exp$ est la réciproque de $\ln$ : $y = e^x \iff x = \ln y$ ; $e^0 = 1$, $e^1 = e$, et $e^x > 0$.
- $e^{a + b} = e^a e^b$, $e^{-a} = \dfrac{1}{e^a}$, $\left(e^a\right)^n = e^{na}$.
- $\left(e^x\right)' = e^x$ : $\exp$ est strictement croissante sur $\R$.
- $e^a = e^b \iff a = b$, $e^a < e^b \iff a < b$, et $e^x = k \iff x = \ln k$ pour $k > 0$.
:::

::: question 1 Simplifier
Simplifier :
1. $A = \dfrac{e^{3x} \times e^{-x}}{e^{x + 1}}$
2. $B = \left(e^x + e^{-x}\right)^2 - \left(e^x - e^{-x}\right)^2$
3. $C = e^{2\ln 3}$
:::

::: etape 1.1 Correction
1. $A = e^{3x - x - (x + 1)} = e^{x - 1}$.
@pause
2. Avec $(p + q)^2 - (p - q)^2 = 4pq$ : $B = 4e^x e^{-x} = 4$.
@pause
3. $C = \left(e^{\ln 3}\right)^2 = 3^2 = 9$.
:::

::: conclusion 1
$A = e^{x - 1}$, $B = 4$ et $C = 9$.
:::

::: question 2 Équations
Résoudre dans $\R$ :
1. $e^{x + 2} = 1$
2. $e^{2x} = -3$
3. $e^{x^2 - 1} = e^{3}$
:::

::: etape 2.1 Correction
1. $e^{x + 2} = e^0 \iff x + 2 = 0 \iff x = -2$.
@pause
2. Une exponentielle est strictement positive : pas de solution.
@pause
3. $x^2 - 1 = 3 \iff x^2 = 4 \iff x = 2$ ou $x = -2$.
:::

::: conclusion 2
1. $S = \{-2\}$. 2. $S = \varnothing$. 3. $S = \{-2 ; 2\}$.
:::

::: question 3 Inéquation
Résoudre $e^{2x} - e^x - 6 < 0$.
:::

::: etape 3.1 Correction
On pose $X = e^x > 0$ : $X^2 - X - 6 = (X - 3)(X + 2)$.
@pause
$X + 2 > 0$, donc l'inéquation équivaut à $X - 3 < 0$, soit $e^x < 3 \iff x < \ln 3$.
:::

::: conclusion 3
$S = ]-\infty ; \ln 3[$.
:::

::: question 4 Dériver avec l'exponentielle
Soit $f(x) = (x - 1)e^x$. Calculer $f'(x)$ et en déduire les variations de $f$.
:::

::: etape 4.1 Correction
$f'(x) = 1 \times e^x + (x - 1)e^x = xe^x$.
@pause
$e^x > 0$, donc $f'(x)$ a le signe de $x$ : $f$ décroît sur $]-\infty ; 0]$ et croît sur $[0 ; +\infty[$.
:::

::: conclusion 4
$f'(x) = xe^x$ ; $f$ a un minimum en $0$, égal à $f(0) = -1$.
:::
