---
id: 7d-fonctions-5
titre: Généralités sur les fonctions 5 · Points particuliers et étude complète
chapitre: Généralités sur les fonctions
niveau: 7e D (sciences de la nature)
---

::: definition 1 Dérivée seconde et concavité
Si $f'$ est elle-même dérivable, sa dérivée est la **dérivée seconde** $f''$.
@pause
- Si $f'' \ge 0$ sur $I$, $f'$ est croissante : la courbe est **au-dessus de ses tangentes**, on dit que $f$ est **convexe**.
- Si $f'' \le 0$ sur $I$, la courbe est **en dessous de ses tangentes** : $f$ est **concave**.
:::

::: definition 2 Point d'inflexion
Un **point d'inflexion** est un point où la courbe **traverse sa tangente**.
@pause
Si $f''$ s'annule **en changeant de signe** en $a$, le point $(a ; f(a))$ est un point d'inflexion.
@pause
Pour un polynôme de degré $3$, le point d'inflexion est aussi le **centre de symétrie** de la courbe.
:::

::: etape A1 La courbe traverse sa tangente
On trace $f(x) = x^3 - 3x^2 + 2$ et sa tangente au point mobile $M$. La mesure affiche $f''(x) = 6x - 6$.
@pause
Pour $x < 1$, la courbe est sous la tangente ; pour $x > 1$, elle est au-dessus. En $x = 1$, la tangente traverse la courbe : c'est le point d'inflexion $I(1 ; 0)$.
> prof: La pause tombe en x = 1, où f'' s'annule. Faire remarquer que I est le centre de symétrie trouvé au cours 1 de ce chapitre.
@animation
modele: libre
titre: Point d'inflexion
variable: x ; -1 ; 3 ; Abscisse de M
ligne: -1.5 ; 0 ; 3.5 ; 0
ligne: 0 ; -3 ; 0 ; 3
ligne: -1 ; -2 ; -0.75 ; -0.109 ; -0.5 ; 1.12 ; -0.25 ; 1.8 ; 0 ; 2 ; 0.25 ; 1.83 ; 0.5 ; 1.38 ; 0.75 ; 0.734 ; 1 ; 0
ligne: 1 ; 0 ; 1.25 ; -0.734 ; 1.5 ; -1.38 ; 1.75 ; -1.83 ; 2 ; -2 ; 2.25 ; -1.8 ; 2.5 ; -1.12 ; 2.75 ; 0.109 ; 3 ; 2
relation: x ; t
relation: y ; x^3-3*x^2+2
relation: p ; 3*x^2-6*x
relation: k ; 1.2/sqrt(1+p^2)
point: M ; x ; y
ligne: x-k ; y-p*k ; x+k ; y+p*k
mesure: seconde ; 6*x-6
notation: f''(x)
repere: 1
@fin
:::

::: etape A2 Dérivée d'une fonction de degré 3
Avec $f(x) = 0{,}5x^3 - 1{,}5x^2 + 1$, la courbe affichée est celle de $f'$. Le point d'inflexion correspond au **minimum** de $f'$, en $x = 1$.
@animation
modele: tangente | a=0.5 ; b=-1.5 ; c=0 ; d=1
@fin
:::

::: rappel Points particuliers à repérer
- **Intersections avec les axes** : $f(0)$ sur l'axe des ordonnées, solutions de $f(x) = 0$ sur l'axe des abscisses.
- **Tangentes horizontales** : là où $f'(x) = 0$.
- **Points anguleux** et **tangentes verticales** : là où $f$ n'est pas dérivable.
- **Points d'inflexion** : là où $f''$ change de signe.
:::

::: methode 1 Plan d'étude d'une fonction
1. Ensemble de définition, puis réduction par parité ou périodicité.
2. Limites aux bornes et asymptotes ou branches infinies.
3. Dérivée, signe de la dérivée, tableau de variations.
4. Points particuliers : intersections avec les axes, tangentes remarquables, points d'inflexion.
5. Position de la courbe par rapport à ses asymptotes ou à une tangente.
6. Tracé : asymptotes et tangentes d'abord, puis la courbe.
:::

::: exemple 1 Position par rapport à une tangente
Soit $f(x) = x^3$. La tangente en $1$ a pour équation $y = 3x - 2$.
@pause
On étudie le signe de la différence :
$$ f(x) - (3x - 2) = x^3 - 3x + 2 = (x - 1)^2(x + 2) $$
@pause
$(x - 1)^2 \ge 0$, donc la différence a le signe de $x + 2$ : la courbe est au-dessus de la tangente pour $x > -2$ et en dessous pour $x < -2$.
:::

::: exemple 2 Étude d'une fonction homographique
Soit $f(x) = \dfrac{2x + 1}{x - 1}$ sur $\R \setminus \{1\}$.
@pause
**Limites** : $\lim\limits_{x \to \pm\infty} f(x) = 2$, asymptote horizontale $y = 2$. En $1$, le numérateur tend vers $3$ : $f \to +\infty$ à droite, $-\infty$ à gauche, asymptote verticale $x = 1$.
@pause
**Dérivée** : $f'(x) = \dfrac{2(x - 1) - (2x + 1)}{(x - 1)^2} = \dfrac{-3}{(x - 1)^2} < 0$.
@tableau
x: -\infty ; 1 ; +\infty
signe f'(x): - ; || ; -
variation f(x): h:2 ; b:-\infty || h:+\infty ; b:2
@fin
@pause
**Points** : $f(0) = -1$ et $f(x) = 0$ pour $x = -\dfrac{1}{2}$. Le centre de symétrie est $\Omega(1 ; 2)$.
@courbe
x: -4 ; 6
y: -5 ; 8
repere: orthonorme
grille: oui
fonction: (2x + 1)/(x - 1) | \mathcal{C}_f
droite: 2 | y = 2 | pointillé
asymptote: 1
@fin
:::

::: conclusion À retenir
- $f'' \ge 0$ : courbe au-dessus de ses tangentes ; $f'' \le 0$ : en dessous.
- $f''$ s'annule en changeant de signe : point d'inflexion, où la courbe traverse sa tangente.
- Position par rapport à une droite : signe de $f(x) - (ax + b)$, souvent en factorisant.
- Plan d'étude : définition, limites, dérivée et variations, points particuliers, positions, tracé.
:::

::: question 1 Point d'inflexion
Soit $f(x) = x^3 - 6x^2 + 9x + 1$.
1. Calculer $f''(x)$ et trouver le point d'inflexion $I$.
2. Donner l'équation de la tangente en $I$.
:::

::: etape 1.1 Correction
1. $f'(x) = 3x^2 - 12x + 9$ et $f''(x) = 6x - 12$, qui s'annule en changeant de signe en $x = 2$.
@pause
$f(2) = 8 - 24 + 18 + 1 = 3$, donc $I(2 ; 3)$.
@pause
2. $f'(2) = 12 - 24 + 9 = -3$, donc $y = -3(x - 2) + 3 = -3x + 9$.
:::

::: conclusion 1
Le point d'inflexion est $I(2 ; 3)$ et la tangente en $I$ a pour équation $y = -3x + 9$.
:::

::: question 2 Point anguleux
Soit $f(x) = |x^2 - 1|$. Étudier la dérivabilité de $f$ en $1$.
:::

::: etape 2.1 Correction
Pour $x$ proche de $1$ avec $x > 1$, $f(x) = x^2 - 1$ ; avec $x < 1$ (et $x > -1$), $f(x) = 1 - x^2$. Et $f(1) = 0$.
@pause
$$ \lim_{x \to 1^+} \frac{x^2 - 1}{x - 1} = \lim_{x \to 1^+} (x + 1) = 2 \\ \lim_{x \to 1^-} \frac{1 - x^2}{x - 1} = \lim_{x \to 1^-} -(x + 1) = -2 $$
:::

::: conclusion 2
$f$ est dérivable à droite et à gauche en $1$ avec des nombres dérivés $2$ et $-2$ différents : la courbe a un point anguleux en $(1 ; 0)$, et $f$ n'est pas dérivable en $1$.
:::

::: question 3 Une fonction trigonométrique
Soit $f(x) = \cos(2x) - 2\cos x$ sur $[0 ; \pi]$.
1. Montrer que $f'(x) = 2\sin x\,(1 - 2\cos x)$.
2. Dresser le tableau de variations de $f$.
:::

::: etape 3.1 Correction
1. $f'(x) = -2\sin(2x) + 2\sin x = -4\sin x\cos x + 2\sin x = 2\sin x\,(1 - 2\cos x)$.
@pause
2. Sur $[0 ; \pi]$, $\sin x \ge 0$. Et $1 - 2\cos x > 0 \iff \cos x < \dfrac{1}{2} \iff x > \dfrac{\pi}{3}$.
@pause
$f(0) = 1 - 2 = -1$, $f\left(\dfrac{\pi}{3}\right) = -\dfrac{1}{2} - 1 = -\dfrac{3}{2}$ et $f(\pi) = 1 + 2 = 3$.
@tableau
x: 0 ; \dfrac{\pi}{3} ; \pi
signe f'(x): 0 ; - ; 0 ; + ; 0
variation f(x): h:-1 ; b:-\dfrac{3}{2} ; h:3
@fin
:::

::: conclusion 3
$f$ décroît de $-1$ à $-\dfrac{3}{2}$ sur $\left[0 ; \dfrac{\pi}{3}\right]$, puis croît jusqu'à $3$ sur $\left[\dfrac{\pi}{3} ; \pi\right]$.
:::

::: question 4 Position d'une courbe et de sa tangente
Soit $f(x) = x^3 - 3x^2 + 2$. Étudier la position de la courbe par rapport à sa tangente au point d'abscisse $0$.
:::

::: etape 4.1 Correction
$f(0) = 2$ et $f'(x) = 3x^2 - 6x$, donc $f'(0) = 0$ : la tangente est $y = 2$.
@pause
$$ f(x) - 2 = x^3 - 3x^2 = x^2(x - 3) $$
@pause
$x^2 \ge 0$, donc la différence a le signe de $x - 3$.
:::

::: conclusion 4
La courbe est en dessous de sa tangente $y = 2$ pour $x < 3$ (elle la touche en $x = 0$) et au-dessus pour $x > 3$.
:::
