---
id: 7d-exponentielles-2
titre: Fonctions exponentielles 2 · Limites, dérivées et primitives
chapitre: Fonctions exponentielles
niveau: 7e D (sciences de la nature)
---

::: theoreme 1 Limites aux bornes
$$ \lim_{x \to +\infty} e^x = +\infty \qquad \lim_{x \to -\infty} e^x = 0 $$
@pause
La droite $y = 0$ (l'axe des abscisses) est **asymptote horizontale** à la courbe de $\exp$ en $-\infty$.
@tableau
x: -\infty ; 0 ; 1 ; +\infty
signe (e^x)': + ; + ; +
variation e^x: b:0 ; m:1 ; m:e ; h:+\infty
@fin
:::

::: etape A1 La tangente à l'exponentielle
On trace la courbe de $\exp$ et sa tangente au point mobile $M(a ; e^a)$. Son coefficient directeur vaut $e^a$, la valeur même de la fonction.
@pause
Équation de la tangente : $y = e^a(x - a) + e^a = e^a(x - a + 1)$. Elle coupe l'axe des abscisses en $x = a - 1$ : **toujours une unité à gauche** du point de contact.
> prof: La pause tombe en a = 0 : la tangente y = x + 1 coupe l'axe en −1 et la pente vaut 1. Suivre le point T : il reste à une unité de l'abscisse de M.
@animation
modele: libre
titre: Tangente à l'exponentielle
variable: a ; -2 ; 1.5 ; Abscisse de M
ligne: -3.5 ; 0 ; 2 ; 0
ligne: 0 ; -0.3 ; 0 ; 5.2
ligne: -2.5 ; 0.0821 ; -2.13 ; 0.119 ; -1.75 ; 0.173 ; -1.38 ; 0.251 ; -1.01 ; 0.365 ; -0.636 ; 0.529 ; -0.264 ; 0.768 ; 0.109 ; 1.12 ; 0.482 ; 1.62 ; 0.855 ; 2.35 ; 1.23 ; 3.41 ; 1.6 ; 4.95
relation: a ; t
point: M ; a ; exp(a)
point: T ; a-1 ; 0
ligne: a-1 ; 0 ; a+0.4 ; 1.4*exp(a)
mesure: pente ; exp(a)
notation: \exp'(a) = e^a
repere: 0
@fin
:::

::: theoreme 2 Croissances comparées
Pour tout entier $n \ge 1$ :
$$ \lim_{x \to +\infty} \frac{e^x}{x} = +\infty \qquad \lim_{x \to +\infty} \frac{e^x}{x^n} = +\infty \qquad \lim_{x \to -\infty} x^n e^x = 0 $$
@pause
À l'infini, **l'exponentielle l'emporte sur toute puissance de $x$**.
@pause
Et en $0$, comme nombre dérivé de $\exp$ en $0$ :
$$ \lim_{x \to 0} \frac{e^x - 1}{x} = 1 $$
:::

::: propriete 1 Une inégalité utile
La tangente en $0$ est $y = x + 1$ et la courbe est au-dessus : pour tout réel $x$,
$$ e^x \ge 1 + x $$
@pause
Preuve : $g(x) = e^x - 1 - x$ a pour dérivée $e^x - 1$, négative sur $]-\infty ; 0]$ et positive ensuite ; son minimum est $g(0) = 0$.
:::

::: propriete 2 Dérivée de eᵘ
Si $u$ est dérivable sur $I$, alors $e^u$ est dérivable sur $I$ et :
$$ \left(e^u\right)' = u'\,e^u $$
@pause
Par exemple $\left(e^{-x}\right)' = -e^{-x}$ et $\left(e^{x^2}\right)' = 2x\,e^{x^2}$.
:::

::: propriete 3 Primitives de u′eᵘ
Une primitive de $u'\,e^u$ est $e^u$. En particulier, pour $a \ne 0$, une primitive de $e^{ax + b}$ est $\dfrac{1}{a}e^{ax + b}$.
:::

::: exemple 1 Lever une indétermination
$\displaystyle\lim_{x \to +\infty} (e^x - x)$ est de la forme $\infty - \infty$.
@pause
$$ e^x - x = x\left(\frac{e^x}{x} - 1\right) $$
et $\dfrac{e^x}{x} \to +\infty$, donc la limite vaut $+\infty$.
:::

::: conclusion À retenir
- $e^x \to +\infty$ en $+\infty$ et $e^x \to 0$ en $-\infty$ (asymptote $y = 0$).
- $\dfrac{e^x}{x^n} \to +\infty$ en $+\infty$, $x^n e^x \to 0$ en $-\infty$, $\dfrac{e^x - 1}{x} \to 1$ en $0$.
- $e^x \ge 1 + x$ pour tout $x$.
- $\left(e^u\right)' = u'e^u$, et $u'e^u$ a pour primitive $e^u$.
:::

::: question 1 Limites
Calculer :
1. $\displaystyle\lim_{x \to -\infty} (x + 1)e^x$
2. $\displaystyle\lim_{x \to +\infty} \frac{e^x}{x^2 + 1}$
3. $\displaystyle\lim_{x \to 0} \frac{e^{2x} - 1}{x}$
:::

::: etape 1.1 Correction
1. $(x + 1)e^x = xe^x + e^x$, et les deux termes tendent vers $0$ : la limite vaut $0$.
@pause
2. $\dfrac{e^x}{x^2 + 1} = \dfrac{e^x}{x^2} \times \dfrac{x^2}{x^2 + 1}$ : le premier facteur tend vers $+\infty$, le second vers $1$.
@pause
3. $\dfrac{e^{2x} - 1}{x} = 2 \times \dfrac{e^{2x} - 1}{2x}$, et avec $X = 2x \to 0$, le quotient tend vers $1$.
:::

::: conclusion 1
Les limites valent $0$, $+\infty$ et $2$.
:::

::: question 2 Dérivées
Calculer la dérivée de :
1. $f(x) = e^{-x^2}$
2. $g(x) = \dfrac{e^x}{e^x + 1}$
3. $h(x) = x^2e^{-x}$
:::

::: etape 2.1 Correction
1. $f'(x) = -2x\,e^{-x^2}$.
@pause
2. $g'(x) = \dfrac{e^x(e^x + 1) - e^x \times e^x}{(e^x + 1)^2} = \dfrac{e^x}{(e^x + 1)^2}$.
@pause
3. $h'(x) = 2x\,e^{-x} - x^2e^{-x} = x(2 - x)e^{-x}$.
:::

::: conclusion 2
$f'(x) = -2xe^{-x^2}$, $g'(x) = \dfrac{e^x}{(e^x + 1)^2}$ et $h'(x) = x(2 - x)e^{-x}$.
:::

::: question 3 Intégrales
Calculer :
1. $I = \displaystyle\int_0^1 e^{2x}\,dx$
2. $J = \displaystyle\int_0^1 x\,e^{x^2}\,dx$
3. $K = \displaystyle\int_0^1 x\,e^{x}\,dx$
:::

::: etape 3.1 Correction
1. $I = \left[\dfrac{1}{2}e^{2x}\right]_0^1 = \dfrac{e^2 - 1}{2}$.
@pause
2. $x\,e^{x^2} = \dfrac{1}{2}u'e^u$ avec $u = x^2$ : $J = \left[\dfrac{1}{2}e^{x^2}\right]_0^1 = \dfrac{e - 1}{2}$.
@pause
3. Par parties avec $u = x$ et $v' = e^x$ : $K = \Big[xe^x\Big]_0^1 - \displaystyle\int_0^1 e^x\,dx = e - (e - 1) = 1$.
:::

::: conclusion 3
$I = \dfrac{e^2 - 1}{2}$, $J = \dfrac{e - 1}{2}$ et $K = 1$.
:::

::: question 4 Étude de x e⁻ˣ
Soit $f(x) = xe^{-x}$ sur $\R$. Étudier ses limites et ses variations.
:::

::: etape 4.1 Correction
En $-\infty$ : $x \to -\infty$ et $e^{-x} \to +\infty$, donc $f(x) \to -\infty$. En $+\infty$ : $f(x) = \dfrac{x}{e^x} \to 0$, asymptote $y = 0$.
@pause
$f'(x) = e^{-x} - xe^{-x} = (1 - x)e^{-x}$, du signe de $1 - x$. $f(1) = \dfrac{1}{e}$.
@tableau
x: -\infty ; 1 ; +\infty
signe f'(x): + ; 0 ; -
variation f(x): b:-\infty ; h:\dfrac{1}{e} ; b:0
@fin
:::

::: conclusion 4
$f$ croît jusqu'à son maximum $\dfrac{1}{e}$ en $x = 1$, puis décroît vers $0$.
:::
