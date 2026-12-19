---
id: 7d-logarithmes-2
titre: Fonctions logarithmes 2 · Limites, dérivées et primitives
chapitre: Fonctions logarithmes
niveau: 7e D (sciences de la nature)
---

::: theoreme 1 Limites aux bornes
$$ \lim_{x \to +\infty} \ln x = +\infty \qquad \lim_{x \to 0^+} \ln x = -\infty $$
@pause
La droite d'équation $x = 0$ (l'axe des ordonnées) est **asymptote verticale** à la courbe de $\ln$.
@pause
Idée de la preuve en $+\infty$ : $\ln(2^n) = n\ln 2$ devient aussi grand qu'on veut, et $\ln$ est croissante. En $0^+$, on utilise $\ln x = -\ln\dfrac{1}{x}$.
:::

::: propriete 1 Variations et tangentes remarquables
@tableau
x: 0 ; 1 ; e ; +\infty
signe \ln'(x): || ; + ; ; + ; ; + ;
variation \ln x: || b:-\infty ; m:0 ; m:1 ; h:+\infty
@fin
@pause
La tangente en $1$ a pour équation $y = x - 1$, et la courbe est **en dessous** de cette tangente :
$$ \ln x \le x - 1 \quad \text{pour tout } x > 0 $$
:::

::: etape A1 Une courbe qui s'aplatit
On trace la courbe de $\ln$ et sa tangente au point mobile $M$. Le coefficient directeur de la tangente vaut $\ln'(x) = \dfrac{1}{x}$.
@pause
La courbe monte toujours, mais de plus en plus lentement : la pente tend vers $0$. C'est la **branche parabolique de direction l'axe des abscisses**.
> prof: La pause tombe en x = 1, où la tangente y = x − 1 a une pente égale à 1. Laisser filer jusqu'à x = 8,3 : la pente n'est plus que 0,12.
@animation
modele: libre
titre: La courbe du logarithme
variable: x ; 0.3 ; 8.3 ; Abscisse de M
ligne: -0.2 ; 0 ; 8.8 ; 0
ligne: 0 ; -2.2 ; 0 ; 2.6
ligne: 0.15 ; -1.9 ; 0.25 ; -1.39 ; 0.4 ; -0.916 ; 0.6 ; -0.511 ; 0.8 ; -0.223 ; 1 ; 0 ; 1.5 ; 0.405 ; 2 ; 0.693 ; 3 ; 1.1 ; 4 ; 1.39 ; 5 ; 1.61 ; 6 ; 1.79 ; 7 ; 1.95 ; 8.5 ; 2.14
relation: x ; t
relation: y ; ln(x)
point: M ; x ; y
ligne: x-0.6 ; y-0.6/x ; x+0.6 ; y+0.6/x
mesure: pente ; 1/x
notation: \ln'(x) = \frac{1}{x}
repere: 1
@fin
:::

::: theoreme 2 Limites de référence
$$ \lim_{x \to +\infty} \frac{\ln x}{x} = 0 \qquad \lim_{x \to 0^+} x\ln x = 0 \qquad \lim_{x \to 0} \frac{\ln(1 + x)}{x} = 1 $$
@pause
Plus généralement, pour tout entier $n \ge 1$ : $\displaystyle\lim_{x \to +\infty} \frac{\ln x}{x^n} = 0$ et $\displaystyle\lim_{x \to 0^+} x^n\ln x = 0$. À l'infini, **toute puissance de $x$ l'emporte sur le logarithme**.
@pause
La troisième limite est le nombre dérivé de $x \mapsto \ln(1 + x)$ en $0$.
:::

::: propriete 2 Dérivée de ln u
Si $u$ est dérivable et **strictement positive** sur $I$, alors $\ln u$ est dérivable sur $I$ et :
$$ \left(\ln u\right)' = \frac{u'}{u} $$
@pause
Si $u$ ne s'annule pas sur $I$ : $\left(\ln|u|\right)' = \dfrac{u'}{u}$.
:::

::: propriete 3 Primitives de u'/u
Si $u$ est dérivable et ne s'annule pas sur $I$, une primitive de $\dfrac{u'}{u}$ sur $I$ est $\ln|u|$.
@pause
En particulier, $\dfrac{1}{x}$ a pour primitive $\ln|x|$ sur $]-\infty ; 0[$ et sur $]0 ; +\infty[$, et $\dfrac{1}{ax + b}$ a pour primitive $\dfrac{1}{a}\ln|ax + b|$.
:::

::: exemple 1 Lever une indétermination
Calculons $\displaystyle\lim_{x \to +\infty} (x - \ln x)$, de la forme $\infty - \infty$.
@pause
$$ x - \ln x = x\left(1 - \frac{\ln x}{x}\right) $$
@pause
$\dfrac{\ln x}{x} \to 0$, donc la parenthèse tend vers $1$ et la limite vaut $+\infty$.
:::

::: exemple 2 Étude de x − 1 − ln x
Soit $f(x) = x - 1 - \ln x$ sur $]0 ; +\infty[$. $f'(x) = 1 - \dfrac{1}{x} = \dfrac{x - 1}{x}$.
@tableau
x: 0 ; 1 ; +\infty
signe f'(x): || ; - ; 0 ; + ;
variation f(x): || h:+\infty ; b:0 ; h:+\infty
@fin
@pause
Le minimum vaut $f(1) = 0$, donc $f(x) \ge 0$ : on retrouve $\ln x \le x - 1$.
:::

::: conclusion À retenir
- $\ln x \to +\infty$ en $+\infty$ et $\ln x \to -\infty$ en $0^+$ ; tangente $y = x - 1$ en $1$.
- $\dfrac{\ln x}{x} \to 0$ en $+\infty$, $x\ln x \to 0$ en $0^+$, $\dfrac{\ln(1 + x)}{x} \to 1$ en $0$.
- $(\ln u)' = \dfrac{u'}{u}$ pour $u > 0$.
- $\dfrac{u'}{u}$ a pour primitive $\ln|u|$ là où $u$ ne s'annule pas.
:::

::: question 1 Limites
Calculer :
1. $\displaystyle\lim_{x \to 0^+} x^2\ln x$
2. $\displaystyle\lim_{x \to +\infty} \frac{\ln(2x + 1)}{x}$
3. $\displaystyle\lim_{x \to 0} \frac{\ln(1 + 3x)}{x}$
:::

::: etape 1.1 Correction
1. C'est la limite de référence avec $n = 2$ : elle vaut $0$.
@pause
2. $\dfrac{\ln(2x + 1)}{x} = \dfrac{\ln(2x + 1)}{2x + 1} \times \dfrac{2x + 1}{x}$. Le premier facteur tend vers $0$ (avec $X = 2x + 1 \to +\infty$), le second vers $2$.
@pause
3. $\dfrac{\ln(1 + 3x)}{x} = 3 \times \dfrac{\ln(1 + 3x)}{3x}$, et avec $X = 3x \to 0$ le quotient tend vers $1$.
:::

::: conclusion 1
Les limites valent $0$, $0$ et $3$.
:::

::: question 2 Dérivées
Calculer la dérivée de chaque fonction sur l'intervalle donné.
1. $f(x) = \ln(x^2 + 1)$ sur $\R$
2. $g(x) = x\ln x - x$ sur $]0 ; +\infty[$
3. $h(x) = \ln\dfrac{x - 1}{x + 1}$ sur $]1 ; +\infty[$
:::

::: etape 2.1 Correction
1. $f'(x) = \dfrac{2x}{x^2 + 1}$.
@pause
2. $g'(x) = \ln x + x \times \dfrac{1}{x} - 1 = \ln x$.
@pause
3. $h(x) = \ln(x - 1) - \ln(x + 1)$, donc $h'(x) = \dfrac{1}{x - 1} - \dfrac{1}{x + 1} = \dfrac{2}{x^2 - 1}$.
:::

::: conclusion 2
$f'(x) = \dfrac{2x}{x^2 + 1}$, $g'(x) = \ln x$ (donc $x\ln x - x$ est une primitive de $\ln x$) et $h'(x) = \dfrac{2}{x^2 - 1}$.
:::

::: question 3 Primitives et intégrales
1. Donner une primitive de $f(x) = \dfrac{x}{x^2 + 4}$ sur $\R$.
2. Calculer $I = \displaystyle\int_1^e \frac{\ln x}{x}\,dx$.
3. Calculer $J = \displaystyle\int_0^1 \frac{1}{2x + 1}\,dx$.
:::

::: etape 3.1 Correction
1. Avec $u = x^2 + 4 > 0$, $f = \dfrac{1}{2}\dfrac{u'}{u}$, donc $F(x) = \dfrac{1}{2}\ln(x^2 + 4)$.
@pause
2. $\dfrac{\ln x}{x} = u'u$ avec $u = \ln x$ : $I = \left[\dfrac{(\ln x)^2}{2}\right]_1^e = \dfrac{1}{2}$.
@pause
3. $J = \left[\dfrac{1}{2}\ln(2x + 1)\right]_0^1 = \dfrac{1}{2}\ln 3$.
:::

::: conclusion 3
$F(x) = \dfrac{1}{2}\ln(x^2 + 4)$, $I = \dfrac{1}{2}$ et $J = \dfrac{\ln 3}{2}$.
:::

::: question 4 Étude de ln x / x
Soit $f(x) = \dfrac{\ln x}{x}$ sur $]0 ; +\infty[$. Étudier ses limites et ses variations.
:::

::: etape 4.1 Correction
En $0^+$ : $\ln x \to -\infty$ et $\dfrac{1}{x} \to +\infty$, donc $f(x) \to -\infty$. En $+\infty$ : $f(x) \to 0$ (limite de référence).
@pause
$$ f'(x) = \frac{\frac{1}{x} \times x - \ln x}{x^2} = \frac{1 - \ln x}{x^2} $$
positive pour $x < e$ et négative pour $x > e$. $f(e) = \dfrac{1}{e}$.
@tableau
x: 0 ; e ; +\infty
signe f'(x): || ; + ; 0 ; - ;
variation f(x): || b:-\infty ; h:\dfrac{1}{e} ; b:0
@fin
:::

::: conclusion 4
$f$ croît de $-\infty$ à $\dfrac{1}{e}$ sur $]0 ; e]$, puis décroît vers $0$ ; l'axe des ordonnées et l'axe des abscisses sont asymptotes.
:::
