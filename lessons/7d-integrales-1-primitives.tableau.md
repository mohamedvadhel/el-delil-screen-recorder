---
id: 7d-integrales-1
titre: Primitives et calcul intégral 1 · Primitives
chapitre: Primitives et calcul intégral
niveau: 7e D (sciences de la nature)
---

::: etape A1 Remonter de la vitesse à la position
Un mobile roule sur une route droite. Sa vitesse à l'instant $t$ (en heures) vaut $v(t) = 60 + 20t$ km/h.
@pause
On cherche sa position $x(t)$ : une fonction dont la **dérivée** est $v$. Par exemple $x(t) = 60t + 10t^2$ convient, car $x'(t) = 60 + 20t$.
@pause
Mais $x(t) = 60t + 10t^2 + 5$ convient aussi : la position dépend du point de départ. C'est la notion de **primitive**.
:::

::: definition 1 Primitive
Soit $f$ définie sur un intervalle $I$. Une **primitive** de $f$ sur $I$ est une fonction $F$ dérivable sur $I$ telle que :
$$ F'(x) = f(x) \quad \text{pour tout } x \in I $$
:::

::: theoreme 1 Ensemble des primitives
- Toute fonction **continue** sur un intervalle $I$ admet des primitives sur $I$.
- Si $F$ est une primitive de $f$ sur $I$, les primitives de $f$ sur $I$ sont les fonctions $x \mapsto F(x) + C$, où $C$ est une constante réelle.
@pause
- Pour $x_0 \in I$ et $y_0$ réel donnés, il existe **une seule** primitive $G$ de $f$ telle que $G(x_0) = y_0$.
:::

::: etape A2 Une famille de courbes parallèles
On trace les primitives $F(x) = \dfrac{x^2}{2} + C$ de $f(x) = x$. Le point $M$ parcourt la courbe qui correspond à la valeur de $C$ choisie ; l'autre courbe correspond à $C = 0$.
@pause
Toutes ces courbes se déduisent les unes des autres par **translation verticale**. À une même abscisse $x$, leurs tangentes sont parallèles : leur pente vaut $f(x) = x$.
> prof: Faire varier C : la tangente au point M garde la même pente, affichée par la mesure. La pause tombe en x = 1, où la pente vaut 1.
@animation
modele: libre
titre: Famille de primitives
variable: x ; -2 ; 2 ; Abscisse de M
param: c ; -2 ; 2 ; 0.5 ; 1
ligne: -2.3 ; 0 ; 2.3 ; 0
ligne: 0 ; -2.3 ; 0 ; 4.5
ligne: -2 ; 2 ; -1.5 ; 1.125 ; -1 ; 0.5 ; -0.5 ; 0.125 ; 0 ; 0 ; 0.5 ; 0.125 ; 1 ; 0.5 ; 1.5 ; 1.125 ; 2 ; 2
ligne: -2 ; 2+c ; -1.5 ; 1.125+c ; -1 ; 0.5+c ; -0.5 ; 0.125+c ; 0 ; c ; 0.5 ; 0.125+c ; 1 ; 0.5+c ; 1.5 ; 1.125+c ; 2 ; 2+c
relation: x ; t
relation: y ; x^2/2+c
point: M ; x ; y
ligne: x-0.8 ; y-0.8*x ; x+0.8 ; y+0.8*x
mesure: pente ; x
notation: F'(x) = f(x)
repere: 1
@fin
:::

::: rappel Primitives usuelles
$C$ désigne une constante réelle.
$$
\begin{array}{c|c|c}
f(x) & F(x) & \text{sur} \\
\hline
k & kx + C & \R \\
x^n \; (n \ne -1) & \dfrac{x^{n+1}}{n + 1} + C & \R \text{ ou } \R^* \\
\dfrac{1}{x^2} & -\dfrac{1}{x} + C & ]-\infty ; 0[ \text{ ou } ]0 ; +\infty[ \\
\dfrac{1}{\sqrt{x}} & 2\sqrt{x} + C & ]0 ; +\infty[ \\
\cos x & \sin x + C & \R \\
\sin x & -\cos x + C & \R
\end{array}
$$
@pause
On vérifie toujours une primitive en la **dérivant**.
:::

::: propriete 1 Primitives et opérations
$u$ est dérivable sur $I$, $a \ne 0$ et $b$ sont des réels.
$$
u'\,u^n \; (n \ne -1) &\longmapsto \frac{u^{n+1}}{n + 1} \\
\frac{u'}{u^2} &\longmapsto -\frac{1}{u} \quad (u \ne 0) \\
\frac{u'}{\sqrt{u}} &\longmapsto 2\sqrt{u} \quad (u > 0) \\
\cos(ax + b) &\longmapsto \frac{1}{a}\sin(ax + b) \\
\sin(ax + b) &\longmapsto -\frac{1}{a}\cos(ax + b)
$$
@pause
Une primitive d'une somme est la somme des primitives, et une primitive de $kf$ est $kF$. Il n'y a **pas** de règle simple pour un produit ou un quotient quelconque.
:::

::: methode 1 Reconnaître une forme
1. On repère la fonction $u$ qui apparaît « à l'intérieur ».
2. On calcule $u'$ et on compare à ce qui reste : on ajuste avec une **constante multiplicative** si besoin.
3. On applique la formule, puis on vérifie en dérivant.
:::

::: exemple 1 Trois primitives
1. $f(x) = 3x^2 - 4x + 1$ : $F(x) = x^3 - 2x^2 + x$.
@pause
2. $g(x) = x(x^2 + 1)^3$. Avec $u = x^2 + 1$, $u' = 2x$, donc $g = \dfrac{1}{2}u'u^3$ et $G(x) = \dfrac{1}{2} \times \dfrac{(x^2 + 1)^4}{4} = \dfrac{(x^2 + 1)^4}{8}$.
@pause
3. $h(x) = \dfrac{2x}{\sqrt{x^2 + 5}}$. Avec $u = x^2 + 5$, $h = \dfrac{u'}{\sqrt{u}}$ et $H(x) = 2\sqrt{x^2 + 5}$.
:::

::: exemple 2 Primitive qui prend une valeur donnée
Trouver la primitive $F$ de $f(x) = \cos(2x)$ telle que $F(0) = 1$.
@pause
Les primitives sont $F(x) = \dfrac{1}{2}\sin(2x) + C$. Puis $F(0) = C = 1$.
@pause
$$ F(x) = \frac{1}{2}\sin(2x) + 1 $$
:::

::: conclusion À retenir
- $F$ est une primitive de $f$ si $F' = f$ ; les autres primitives sont $F + C$.
- Une seule primitive prend une valeur donnée en un point donné.
- Formes à reconnaître : $u'u^n$, $\dfrac{u'}{u^2}$, $\dfrac{u'}{\sqrt{u}}$, $\cos(ax + b)$, $\sin(ax + b)$.
- On vérifie toujours en dérivant.
:::

::: question 1 Primitives de polynômes et de puissances
Déterminer une primitive de chaque fonction sur l'intervalle indiqué.
1. $f(x) = 5x^4 - 6x + 2$ sur $\R$
2. $g(x) = \dfrac{3}{x^2}$ sur $]0 ; +\infty[$
3. $h(x) = \dfrac{1}{\sqrt{x}} + x$ sur $]0 ; +\infty[$
:::

::: etape 1.1 Correction
1. $F(x) = x^5 - 3x^2 + 2x$.
@pause
2. $\dfrac{1}{x^2}$ a pour primitive $-\dfrac{1}{x}$, donc $G(x) = -\dfrac{3}{x}$.
@pause
3. $H(x) = 2\sqrt{x} + \dfrac{x^2}{2}$.
:::

::: conclusion 1
$F(x) = x^5 - 3x^2 + 2x$, $G(x) = -\dfrac{3}{x}$ et $H(x) = 2\sqrt{x} + \dfrac{x^2}{2}$, chacune à une constante près.
:::

::: question 2 Reconnaître une forme
Déterminer une primitive de chaque fonction.
1. $f(x) = (3x - 1)^5$ sur $\R$
2. $g(x) = \dfrac{x}{(x^2 + 1)^2}$ sur $\R$
3. $h(x) = \sin(3x) - \cos\left(\dfrac{x}{2}\right)$ sur $\R$
:::

::: etape 2.1 Correction
1. Avec $u = 3x - 1$, $u' = 3$ : $f = \dfrac{1}{3}u'u^5$, donc $F(x) = \dfrac{1}{3} \times \dfrac{(3x - 1)^6}{6} = \dfrac{(3x - 1)^6}{18}$.
@pause
2. Avec $u = x^2 + 1$, $u' = 2x$ : $g = \dfrac{1}{2}\dfrac{u'}{u^2}$, donc $G(x) = -\dfrac{1}{2(x^2 + 1)}$.
@pause
3. $H(x) = -\dfrac{1}{3}\cos(3x) - 2\sin\left(\dfrac{x}{2}\right)$.
:::

::: conclusion 2
$F(x) = \dfrac{(3x - 1)^6}{18}$, $G(x) = -\dfrac{1}{2(x^2 + 1)}$ et $H(x) = -\dfrac{1}{3}\cos(3x) - 2\sin\left(\dfrac{x}{2}\right)$.
:::

::: question 3 Une condition initiale
Trouver la primitive $F$ de $f(x) = \dfrac{x}{\sqrt{x^2 + 9}}$ sur $\R$ telle que $F(4) = 0$.
:::

::: etape 3.1 Correction
Avec $u = x^2 + 9 > 0$, $f = \dfrac{1}{2}\dfrac{u'}{\sqrt{u}}$, donc $F(x) = \sqrt{x^2 + 9} + C$.
@pause
$F(4) = \sqrt{25} + C = 5 + C = 0$, donc $C = -5$.
:::

::: conclusion 3
$F(x) = \sqrt{x^2 + 9} - 5$.
:::

::: question 4 Retrouver la position
La vitesse d'un mobile vaut $v(t) = 3t^2 - 2t$ (en m/s) et sa position est $x(0) = 4$ m. Donner $x(t)$, puis $x(2)$.
:::

::: etape 4.1 Correction
$x$ est la primitive de $v$ qui vaut $4$ en $0$ : $x(t) = t^3 - t^2 + C$ avec $C = 4$.
@pause
$x(2) = 8 - 4 + 4 = 8$.
:::

::: conclusion 4
$x(t) = t^3 - t^2 + 4$ et $x(2) = 8$ m.
:::
