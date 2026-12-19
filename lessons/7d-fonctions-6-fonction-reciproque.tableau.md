---
id: 7d-fonctions-6
titre: Généralités sur les fonctions 6 · Bijection et fonction réciproque
chapitre: Généralités sur les fonctions
niveau: 7e D (sciences de la nature)
---

::: rappel Résoudre f(x) = k
Au cours 3, on a vu que si $f$ est **continue** et **strictement monotone** sur un intervalle, l'équation $f(x) = k$ a **une seule** solution pour chaque $k$ atteint.
@pause
On peut donc « remonter » de $k$ vers cette solution : c'est l'idée de la fonction réciproque.
:::

::: theoreme 1 Théorème de la bijection
Soit $f$ **continue** et **strictement monotone** sur un intervalle $I$. Alors :
- $J = f(I)$ est un intervalle ;
- $f$ est une **bijection** de $I$ sur $J$ : tout $y \in J$ a **un unique** antécédent $x \in I$.
@pause
Les bornes de $J$ sont les valeurs ou les limites de $f$ aux bornes de $I$, dans l'ordre si $f$ est croissante et dans l'ordre inverse si elle est décroissante.
:::

::: definition 1 Fonction réciproque
La **fonction réciproque** de $f$ est la fonction $f^{-1}$ définie sur $J$ qui, à chaque $y \in J$, associe son unique antécédent $x \in I$ :
$$ y = f(x) \text{ avec } x \in I \iff x = f^{-1}(y) \text{ avec } y \in J $$
@pause
On a $f^{-1}(f(x)) = x$ pour tout $x \in I$ et $f\left(f^{-1}(y)\right) = y$ pour tout $y \in J$.
@pause
Attention : $f^{-1}$ ne veut pas dire $\dfrac{1}{f}$.
:::

::: propriete 1 Propriétés de la réciproque
- $f^{-1}$ est **continue** sur $J$ et a le **même sens de variation** que $f$.
- Dans un repère **orthonormé**, les courbes de $f$ et de $f^{-1}$ sont **symétriques par rapport à la droite** $y = x$.
:::

::: etape A1 Deux courbes symétriques
On trace $f(x) = \dfrac{x^2}{2}$ sur $[0 ; 2{,}5]$, sa réciproque $f^{-1}(x) = \sqrt{2x}$ et la droite $y = x$.
@pause
Le point $M(x ; f(x))$ parcourt la courbe de $f$ et $N(f(x) ; x)$ celle de $f^{-1}$ : le segment $[MN]$ est toujours **perpendiculaire** à la droite $y = x$, et son milieu est **sur** cette droite.
> prof: La pause tombe en x = 1 : M(1 ; 0,5) et N(0,5 ; 1). Les deux courbes se coupent sur la droite y = x, en O et en (2 ; 2).
@animation
modele: libre
titre: Courbe réciproque
variable: x ; 0.2 ; 2.5 ; Abscisse de M
ligne: -0.3 ; 0 ; 3.3 ; 0
ligne: 0 ; -0.3 ; 0 ; 3.3
ligne: 0 ; 0 ; 3.2 ; 3.2
ligne: 0 ; 0 ; 0.25 ; 0.03125 ; 0.5 ; 0.125 ; 0.75 ; 0.2812 ; 1 ; 0.5 ; 1.25 ; 0.7812 ; 1.5 ; 1.125 ; 1.75 ; 1.531 ; 2 ; 2 ; 2.25 ; 2.531 ; 2.5 ; 3.125
ligne: 0 ; 0 ; 0.03125 ; 0.25 ; 0.125 ; 0.5 ; 0.2812 ; 0.75 ; 0.5 ; 1 ; 0.7812 ; 1.25 ; 1.125 ; 1.5 ; 1.531 ; 1.75 ; 2 ; 2 ; 2.531 ; 2.25 ; 3.125 ; 2.5
relation: x ; t
point: M ; x ; x^2/2
point: N ; x^2/2 ; x
segment: M ; N
mesure: image ; x^2/2
notation: f(x)
repere: 1
@fin
:::

::: methode 1 Trouver l'expression de la réciproque
1. On justifie que $f$ est une bijection de $I$ sur $J$.
2. Pour $y \in J$, on **résout** $f(x) = y$ en exprimant $x$ en fonction de $y$, en gardant la solution qui est dans $I$.
3. On écrit $f^{-1}(y) = \dots$, puis on renomme la variable si on veut : $f^{-1}(x) = \dots$
:::

::: exemple 1 La racine carrée, réciproque du carré
$f(x) = x^2$ est continue et strictement croissante sur $I = [0 ; +\infty[$, avec $f(0) = 0$ et $\lim\limits_{x \to +\infty} f(x) = +\infty$ : c'est une bijection de $[0 ; +\infty[$ sur $[0 ; +\infty[$.
@pause
Pour $y \ge 0$, $x^2 = y$ avec $x \ge 0$ donne $x = \sqrt{y}$. Donc $f^{-1}(y) = \sqrt{y}$.
@pause
La courbe de la racine carrée est la symétrique de la demi-parabole par rapport à $y = x$.
:::

::: theoreme 2 Dérivée de la réciproque
Soit $f$ dérivable et bijective de $I$ sur $J$, et $y_0 = f(x_0)$. Si $f'(x_0) \ne 0$, alors $f^{-1}$ est dérivable en $y_0$ et :
$$ \left(f^{-1}\right)'(y_0) = \frac{1}{f'(x_0)} = \frac{1}{f'\left(f^{-1}(y_0)\right)} $$
@pause
Si $f'(x_0) = 0$, la courbe de $f$ a une tangente horizontale en $x_0$, et celle de $f^{-1}$ a une **tangente verticale** en $y_0$.
@pause
Par symétrie, les coefficients directeurs des tangentes en des points symétriques sont **inverses** l'un de l'autre.
:::

::: exemple 2 Dérivée de la racine carrée retrouvée
Avec $f(x) = x^2$ sur $]0 ; +\infty[$, la réciproque est $r(y) = \sqrt{y}$. Pour $y > 0$ :
$$ r'(y) = \frac{1}{f'\left(\sqrt{y}\right)} = \frac{1}{2\sqrt{y}} $$
:::

::: conclusion À retenir
- Continue et strictement monotone sur $I$ : bijection de $I$ sur l'intervalle $J = f(I)$.
- $y = f(x)$ avec $x \in I$ équivaut à $x = f^{-1}(y)$ avec $y \in J$.
- $f^{-1}$ est continue, de même sens de variation, et sa courbe est symétrique de celle de $f$ par rapport à $y = x$.
- $\left(f^{-1}\right)'(y) = \dfrac{1}{f'\left(f^{-1}(y)\right)}$ quand ce dénominateur n'est pas nul.
:::

::: question 1 Réciproque d'une fonction du second degré
Soit $f(x) = x^2 - 4x + 5$ sur $I = [2 ; +\infty[$.
1. Montrer que $f$ est une bijection de $I$ sur un intervalle $J$ à préciser.
2. Déterminer $f^{-1}(x)$ pour $x \in J$.
:::

::: etape 1.1 Correction
1. $f'(x) = 2x - 4 > 0$ pour $x > 2$ : $f$ est continue et strictement croissante sur $I$. $f(2) = 1$ et $\lim\limits_{x \to +\infty} f(x) = +\infty$, donc $J = [1 ; +\infty[$.
@pause
2. On écrit $f(x) = (x - 2)^2 + 1$. Pour $y \ge 1$ :
$$ (x - 2)^2 + 1 = y \iff (x - 2)^2 = y - 1 \iff x - 2 = \sqrt{y - 1} $$
car $x - 2 \ge 0$.
:::

::: conclusion 1
$f$ est une bijection de $[2 ; +\infty[$ sur $[1 ; +\infty[$, et $f^{-1}(x) = 2 + \sqrt{x - 1}$.
:::

::: question 2 Réciproque d'une fonction homographique
Soit $f(x) = \dfrac{2x + 1}{x - 1}$ sur $I = ]1 ; +\infty[$. On a vu que $f$ y est strictement décroissante, de limite $+\infty$ en $1$ et $2$ en $+\infty$. Déterminer $f^{-1}$.
:::

::: etape 2.1 Correction
$f$ est une bijection de $]1 ; +\infty[$ sur $J = ]2 ; +\infty[$. Pour $y > 2$ :
$$ \frac{2x + 1}{x - 1} = y \iff 2x + 1 = xy - y \iff x(y - 2) = y + 1 \iff x = \frac{y + 1}{y - 2} $$
:::

::: conclusion 2
$f^{-1}(x) = \dfrac{x + 1}{x - 2}$ pour $x > 2$.
:::

::: question 3 Dérivée de la réciproque en un point
Soit $f(x) = x^3 + x$ sur $\R$.
1. Montrer que $f$ est une bijection de $\R$ sur $\R$.
2. Calculer $\left(f^{-1}\right)'(2)$ et donner l'équation de la tangente à la courbe de $f^{-1}$ au point d'abscisse $2$.
:::

::: etape 3.1 Correction
1. $f'(x) = 3x^2 + 1 > 0$ : $f$ est continue et strictement croissante, de limites $-\infty$ et $+\infty$. C'est une bijection de $\R$ sur $\R$.
@pause
2. $f(1) = 2$, donc $f^{-1}(2) = 1$. Et $f'(1) = 4 \ne 0$ :
$$ \left(f^{-1}\right)'(2) = \frac{1}{f'(1)} = \frac{1}{4} $$
@pause
La tangente passe par $(2 ; 1)$ : $y = \dfrac{1}{4}(x - 2) + 1$.
:::

::: conclusion 3
$\left(f^{-1}\right)'(2) = \dfrac{1}{4}$, et la tangente a pour équation $y = \dfrac{1}{4}x + \dfrac{1}{2}$.
:::

::: question 4 Réciproque de la restriction du sinus
Soit $f(x) = \sin x$ sur $I = \left[-\dfrac{\pi}{2} ; \dfrac{\pi}{2}\right]$, et $g$ sa réciproque.
1. Montrer que $f$ est une bijection de $I$ sur $[-1 ; 1]$.
2. Calculer $g\left(\dfrac{1}{2}\right)$ puis $g'\left(\dfrac{1}{2}\right)$.
:::

::: etape 4.1 Correction
1. $f'(x) = \cos x > 0$ sur $\left]-\dfrac{\pi}{2} ; \dfrac{\pi}{2}\right[$ : $f$ est continue et strictement croissante, avec $f\left(-\dfrac{\pi}{2}\right) = -1$ et $f\left(\dfrac{\pi}{2}\right) = 1$.
@pause
2. $\sin\dfrac{\pi}{6} = \dfrac{1}{2}$ et $\dfrac{\pi}{6} \in I$, donc $g\left(\dfrac{1}{2}\right) = \dfrac{\pi}{6}$.
@pause
$$ g'\left(\frac{1}{2}\right) = \frac{1}{\cos\frac{\pi}{6}} = \frac{1}{\frac{\sqrt{3}}{2}} = \frac{2\sqrt{3}}{3} $$
:::

::: conclusion 4
$g\left(\dfrac{1}{2}\right) = \dfrac{\pi}{6}$ et $g'\left(\dfrac{1}{2}\right) = \dfrac{2\sqrt{3}}{3}$.
:::
