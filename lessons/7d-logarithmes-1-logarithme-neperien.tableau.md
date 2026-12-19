---
id: 7d-logarithmes-1
titre: Fonctions logarithmes 1 · La fonction logarithme népérien
chapitre: Fonctions logarithmes
niveau: 7e D (sciences de la nature)
---

::: rappel Une primitive qui manque
On connaît une primitive de $x^n$ pour tout entier $n \ne -1$. Mais aucune des fonctions vues jusqu'ici n'a pour dérivée $\dfrac{1}{x}$.
@pause
La fonction $x \mapsto \dfrac{1}{x}$ est continue sur $]0 ; +\infty[$ : elle y a donc des primitives. On en choisit une et on lui donne un nom.
:::

::: definition 1 Logarithme népérien
La fonction **logarithme népérien**, notée $\ln$, est la primitive de $x \mapsto \dfrac{1}{x}$ sur $]0 ; +\infty[$ qui s'annule en $1$ :
$$ \ln x = \int_1^x \frac{1}{t}\,dt \qquad \ln'(x) = \frac{1}{x} \qquad \ln 1 = 0 $$
@pause
Elle est définie, continue et dérivable sur $]0 ; +\infty[$, et **strictement croissante** car $\dfrac{1}{x} > 0$.
:::

::: etape A1 Le logarithme comme une aire
On trace l'hyperbole $y = \dfrac{1}{t}$. Pour $x > 1$, $\ln x$ est l'aire sous l'hyperbole entre $t = 1$ et $t = x$ ; pour $x < 1$, c'est l'opposé de l'aire entre $x$ et $1$.
@pause
Il existe un nombre pour lequel cette aire vaut exactement $1$ : on le note $e$.
> prof: La mesure donne ln x. Elle est négative tant que x < 1, nulle en 1, et vaut 1 à la pause, quand x atteint e ≈ 2,718.
@animation
modele: libre
titre: Le logarithme comme une aire
variable: x ; 0.2 ; 5 ; Abscisse de M
ligne: -0.1 ; 0 ; 5.3 ; 0
ligne: 0 ; -0.1 ; 0 ; 5.2
ligne: 0.2 ; 5 ; 0.25 ; 4 ; 0.33 ; 3.03 ; 0.5 ; 2 ; 0.75 ; 1.33 ; 1 ; 1 ; 1.5 ; 0.667 ; 2 ; 0.5 ; 2.5 ; 0.4 ; 3 ; 0.333 ; 3.5 ; 0.286 ; 4 ; 0.25 ; 4.5 ; 0.222 ; 5 ; 0.2
ligne: 1 ; 0 ; 1 ; 1
relation: x ; t
point: M ; x ; 1/x
point: H ; x ; 0
segment: H ; M
mesure: logx ; ln(x)
notation: \ln x
repere: 2.71828
@fin
:::

::: definition 2 Le nombre e
$\ln$ est continue et strictement croissante, et prend des valeurs aussi grandes qu'on veut (cours 2) : il existe un **unique** réel $e$ tel que
$$ \ln e = 1 \qquad e \approx 2{,}718 $$
:::

::: theoreme 1 Propriétés algébriques
Pour tous réels $a > 0$ et $b > 0$, et tout entier relatif $n$ :
$$
\ln(ab) &= \ln a + \ln b \\
\ln\left(\frac{1}{a}\right) &= -\ln a \qquad \ln\left(\frac{a}{b}\right) = \ln a - \ln b \\
\ln(a^n) &= n\ln a \qquad \ln\sqrt{a} = \frac{1}{2}\ln a
$$
:::

::: demonstration 1 Le logarithme transforme un produit en somme
On fixe $a > 0$ et on pose $g(x) = \ln(ax) - \ln x$ pour $x > 0$.
@pause
$$ g'(x) = \frac{a}{ax} - \frac{1}{x} = 0 $$
donc $g$ est constante : $g(x) = g(1) = \ln a - \ln 1 = \ln a$.
@pause
Avec $x = b$ : $\ln(ab) - \ln b = \ln a$. Les autres formules s'en déduisent.
:::

::: propriete 1 Équations et inéquations
Comme $\ln$ est strictement croissante sur $]0 ; +\infty[$, pour $a > 0$ et $b > 0$ :
$$ \ln a = \ln b \iff a = b \qquad \ln a < \ln b \iff a < b $$
@pause
En particulier : $\ln x > 0 \iff x > 1$ et $\ln x < 0 \iff 0 < x < 1$.
:::

::: methode 1 Résoudre une équation avec ln
1. Écrire les **conditions d'existence** : chaque argument de $\ln$ doit être strictement positif.
2. Se ramener à $\ln A = \ln B$ (ou $\ln A < \ln B$) avec les propriétés algébriques.
3. Résoudre $A = B$, puis **garder** les solutions qui respectent les conditions.
:::

::: exemple 1 Une équation
Résoudre $\ln(x - 1) + \ln(x + 1) = \ln 3$.
@pause
Conditions : $x - 1 > 0$ et $x + 1 > 0$, donc $x > 1$.
@pause
$\ln\left((x - 1)(x + 1)\right) = \ln 3 \iff x^2 - 1 = 3 \iff x = 2$ ou $x = -2$.
@pause
Seul $x = 2$ vérifie $x > 1$ : $S = \{2\}$.
:::

::: exemple 2 Une inéquation
Résoudre $\ln(2x - 4) \le 0$.
@pause
Condition : $2x - 4 > 0$, soit $x > 2$. Puis $\ln(2x - 4) \le \ln 1 \iff 2x - 4 \le 1 \iff x \le \dfrac{5}{2}$.
@pause
$S = \left]2 ; \dfrac{5}{2}\right]$.
@courbe
x: -0.5 ; 6
y: -2.5 ; 2.5
repere: orthonorme
grille: oui
fonction: ln(x) | \ln
lecture: y = 1 | e | 1
@fin
:::

::: conclusion À retenir
- $\ln$ est la primitive de $\dfrac{1}{x}$ sur $]0 ; +\infty[$ qui s'annule en $1$ ; elle est strictement croissante.
- $\ln 1 = 0$, $\ln e = 1$ avec $e \approx 2{,}718$.
- $\ln(ab) = \ln a + \ln b$, $\ln\dfrac{a}{b} = \ln a - \ln b$, $\ln(a^n) = n\ln a$.
- $\ln a = \ln b \iff a = b$ et $\ln a < \ln b \iff a < b$, après les conditions d'existence.
:::

::: question 1 Simplifier
Exprimer en fonction de $\ln 2$ et $\ln 3$ :
1. $A = \ln 72$
2. $B = \ln\dfrac{16}{27}$
3. $C = \ln\sqrt{6} - \ln\dfrac{1}{12}$
:::

::: etape 1.1 Correction
1. $72 = 2^3 \times 3^2$, donc $A = 3\ln 2 + 2\ln 3$.
@pause
2. $B = \ln 2^4 - \ln 3^3 = 4\ln 2 - 3\ln 3$.
@pause
3. $\ln\sqrt{6} = \dfrac{1}{2}(\ln 2 + \ln 3)$ et $-\ln\dfrac{1}{12} = \ln 12 = 2\ln 2 + \ln 3$, donc $C = \dfrac{5}{2}\ln 2 + \dfrac{3}{2}\ln 3$.
:::

::: conclusion 1
$A = 3\ln 2 + 2\ln 3$, $B = 4\ln 2 - 3\ln 3$ et $C = \dfrac{5}{2}\ln 2 + \dfrac{3}{2}\ln 3$.
:::

::: question 2 Équations
Résoudre dans $\R$ :
1. $\ln(3x + 1) = \ln(x + 5)$
2. $\ln x + \ln(x - 3) = \ln 4$
:::

::: etape 2.1 Correction
1. Conditions : $x > -\dfrac{1}{3}$ et $x > -5$, donc $x > -\dfrac{1}{3}$. Puis $3x + 1 = x + 5 \iff x = 2$, qui convient.
@pause
2. Conditions : $x > 0$ et $x > 3$, donc $x > 3$. Puis $x(x - 3) = 4 \iff x^2 - 3x - 4 = 0 \iff x = 4$ ou $x = -1$.
@pause
Seul $4$ vérifie $x > 3$.
:::

::: conclusion 2
1. $S = \{2\}$. 2. $S = \{4\}$.
:::

::: question 3 Inéquation
Résoudre $\ln(x + 2) > \ln(2x - 1)$.
:::

::: etape 3.1 Correction
Conditions : $x > -2$ et $x > \dfrac{1}{2}$, donc $x > \dfrac{1}{2}$.
@pause
$\ln$ est strictement croissante : $x + 2 > 2x - 1 \iff x < 3$.
:::

::: conclusion 3
$S = \left]\dfrac{1}{2} ; 3\right[$.
:::

::: question 4 Équation du second degré en ln x
Résoudre $(\ln x)^2 - \ln x - 2 = 0$.
:::

::: etape 4.1 Correction
Condition : $x > 0$. On pose $X = \ln x$ : $X^2 - X - 2 = 0 \iff X = 2$ ou $X = -1$.
@pause
$\ln x = 2 = 2\ln e = \ln e^2 \iff x = e^2$, et $\ln x = -1 = \ln\dfrac{1}{e} \iff x = \dfrac{1}{e}$.
:::

::: conclusion 4
$S = \left\{\dfrac{1}{e} ; e^2\right\}$.
:::
