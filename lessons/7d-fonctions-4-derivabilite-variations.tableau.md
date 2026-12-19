---
id: 7d-fonctions-4
titre: Généralités sur les fonctions 4 · Dérivabilité, tangentes et variations
chapitre: Généralités sur les fonctions
niveau: 7e D (sciences de la nature)
---

::: etape A1 De la sécante à la tangente
On trace la parabole $y = x^2$, le point fixe $A(1 ; 1)$ et un point $M$ d'abscisse $1 + h$. La droite $(AM)$ est une **sécante**.
@pause
Quand $h$ diminue, $M$ glisse vers $A$ et la sécante se rapproche de la **tangente** en $A$. Son coefficient directeur, le **taux d'accroissement**, se rapproche de $2$.
$$ \frac{f(1 + h) - f(1)}{h} = \frac{(1 + h)^2 - 1}{h} = 2 + h $$
> prof: Aller à la fin (h = 1,05), puis reculer pas à pas (touche ,) pour faire tendre h vers 0. Au repère, h = 0,3 et le taux vaut 2,3. Avec h = 0,05, la sécante se confond presque avec la tangente y = 2x − 1 déjà tracée.
@animation
modele: libre
titre: Sécante et tangente
variable: h ; 0.05 ; 1.05 ; Écart h
ligne: -0.6 ; 0 ; 2.4 ; 0
ligne: 0 ; -1.2 ; 0 ; 5
ligne: -0.5 ; 0.25 ; -0.25 ; 0.0625 ; 0 ; 0 ; 0.25 ; 0.0625 ; 0.5 ; 0.25 ; 0.75 ; 0.5625 ; 1 ; 1 ; 1.25 ; 1.5625 ; 1.5 ; 2.25 ; 1.75 ; 3.0625 ; 2 ; 4 ; 2.2 ; 4.84
ligne: 0 ; -1 ; 2.2 ; 3.4
relation: h ; t
point: A ; 1 ; 1
point: M ; 1+h ; (1+h)^2
ligne: 0.3 ; 1-0.7*(2+h) ; 2.25 ; 1+1.25*(2+h)
mesure: pente ; 2+h
notation: \frac{f(1+h)-f(1)}{h}
repere: 0.3
@fin
:::

::: definition 1 Nombre dérivé et tangente
$f$ est **dérivable en $a$** si le taux d'accroissement $\dfrac{f(a + h) - f(a)}{h}$ a une **limite finie** quand $h$ tend vers $0$. Cette limite est le **nombre dérivé** $f'(a)$ :
$$ f'(a) = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h} $$
@pause
La **tangente** à la courbe au point d'abscisse $a$ est la droite de coefficient directeur $f'(a)$ passant par $(a ; f(a))$ :
$$ y = f'(a)(x - a) + f(a) $$
:::

::: definition 2 Dérivabilité à gauche, à droite
Si la limite du taux d'accroissement n'existe que pour $h \to 0^+$ (ou $h \to 0^-$), $f$ est dérivable **à droite** (ou **à gauche**) en $a$. La courbe a une **demi-tangente**.
@pause
- Si les nombres dérivés à gauche et à droite existent mais sont **différents**, la courbe a un **point anguleux** : c'est le cas de $x \mapsto |x|$ en $0$, avec $-1$ à gauche et $1$ à droite.
- Si le taux d'accroissement tend vers $\pm\infty$, la courbe a une **tangente verticale** : c'est le cas de $x \mapsto \sqrt{x}$ en $0$, car $\dfrac{\sqrt{h}}{h} = \dfrac{1}{\sqrt{h}} \to +\infty$.
:::

::: rappel Dérivées usuelles
$$
\begin{array}{c|c|c}
f(x) & f'(x) & \text{valable sur} \\
\hline
k & 0 & \R \\
x^n \; (n \ge 1) & n\,x^{n-1} & \R \\
\dfrac{1}{x} & -\dfrac{1}{x^2} & \R^* \\
\sqrt{x} & \dfrac{1}{2\sqrt{x}} & ]0 ; +\infty[ \\
\sin x & \cos x & \R \\
\cos x & -\sin x & \R
\end{array}
$$
:::

::: propriete 1 Opérations sur les dérivées
$u$ et $v$ sont dérivables sur un intervalle $I$, $k$ est un réel.
$$
(u + v)' &= u' + v' \qquad (ku)' = k\,u' \qquad (uv)' = u'v + uv' \\
\left(\frac{u}{v}\right)' &= \frac{u'v - uv'}{v^2} \qquad \left(\frac{1}{v}\right)' = -\frac{v'}{v^2} \\
(u^n)' &= n\,u'\,u^{n-1} \qquad \left(\sqrt{u}\right)' = \frac{u'}{2\sqrt{u}} \; (u > 0)
$$
@pause
**Fonction composée** : $(v \circ u)' = u' \times (v' \circ u)$. Par exemple $\left(\sin(ax + b)\right)' = a\cos(ax + b)$.
:::

::: exemple 1 Calculer des dérivées
1. $f(x) = (2x - 1)^4$ : $f'(x) = 4 \times 2 \times (2x - 1)^3 = 8(2x - 1)^3$.
@pause
2. $g(x) = \sqrt{x^2 + 3}$ : $g'(x) = \dfrac{2x}{2\sqrt{x^2 + 3}} = \dfrac{x}{\sqrt{x^2 + 3}}$.
@pause
3. $h(x) = \dfrac{x + 1}{x - 2}$ : $h'(x) = \dfrac{1 \times (x - 2) - (x + 1) \times 1}{(x - 2)^2} = \dfrac{-3}{(x - 2)^2}$.
:::

::: theoreme 1 Dérivée et sens de variation
Soit $f$ dérivable sur un **intervalle** $I$.
- Si $f'(x) > 0$ sur $I$ (sauf en des points isolés où elle s'annule), $f$ est strictement croissante sur $I$.
- Si $f'(x) < 0$ sur $I$ (sauf en des points isolés), $f$ est strictement décroissante sur $I$.
- Si $f' = 0$ sur $I$, $f$ est constante sur $I$.
@pause
Si $f'$ **s'annule en changeant de signe** en $a$, $f$ admet un **extremum local** en $a$, et la tangente y est horizontale.
:::

::: etape A2 La tangente et le signe de la dérivée
On trace $f(x) = x^3 - 3x + 1$ et sa tangente au point mobile. La courbe affichée est celle de $f'(x) = 3x^2 - 3$.
@pause
Là où $f'$ est négative, la tangente descend et $f$ décroît ; aux abscisses $-1$ et $1$, la tangente est horizontale.
> prof: Arrêter le point en x = −1 et x = 1 : maximum local f(−1) = 3 et minimum local f(1) = −1. La pause est à l'origine, où la pente vaut −3.
@animation
modele: tangente | a=1 ; b=0 ; c=-3 ; d=1
@fin
:::

::: exemple 2 Étudier les variations
Soit $f(x) = x^3 - 3x + 1$ sur $\R$. $f'(x) = 3x^2 - 3 = 3(x - 1)(x + 1)$.
@pause
$f(-1) = 3$, $f(1) = -1$, et en l'infini $f$ a les limites de $x^3$.
@tableau
x: -\infty ; -1 ; 1 ; +\infty
signe f'(x): + ; 0 ; - ; 0 ; +
variation f(x): b:-\infty ; h:3 ; b:-1 ; h:+\infty
@fin
:::

::: theoreme 2 Inégalité des accroissements finis
Soit $f$ dérivable sur $[a ; b]$. S'il existe des réels $m$ et $M$ tels que $m \le f'(x) \le M$ pour tout $x \in [a ; b]$, alors :
$$ m(b - a) \le f(b) - f(a) \le M(b - a) $$
@pause
Forme équivalente : si $|f'(x)| \le M$ sur $I$, alors $|f(x) - f(y)| \le M\,|x - y|$ pour tous $x$ et $y$ de $I$.
:::

::: exemple 3 Une inégalité avec la fonction sinus
Pour tous réels $x$ et $y$, $|\sin x - \sin y| \le |x - y|$, car $|\sin'(t)| = |\cos t| \le 1$.
@pause
Avec $y = 0$ : $|\sin x| \le |x|$ pour tout réel $x$.
:::

::: conclusion À retenir
- $f'(a)$ est la limite du taux d'accroissement ; la tangente a pour équation $y = f'(a)(x - a) + f(a)$.
- Nombres dérivés à gauche et à droite différents : point anguleux ; taux infini : tangente verticale.
- $(v \circ u)' = u' \times (v' \circ u)$, $(u^n)' = n\,u'\,u^{n-1}$, $(\sqrt{u})' = \dfrac{u'}{2\sqrt{u}}$.
- Le signe de $f'$ donne les variations de $f$ ; $f'$ s'annule en changeant de signe en un extremum local.
- $m \le f' \le M$ sur $[a ; b]$ donne $m(b - a) \le f(b) - f(a) \le M(b - a)$.
:::

::: question 1 Équation d'une tangente
Soit $f(x) = \dfrac{2x - 1}{x + 1}$. Donner l'équation de la tangente à sa courbe au point d'abscisse $0$.
:::

::: etape 1.1 Correction
$f(0) = -1$ et :
$$ f'(x) = \frac{2(x + 1) - (2x - 1)}{(x + 1)^2} = \frac{3}{(x + 1)^2} $$
donc $f'(0) = 3$.
@pause
$$ y = f'(0)(x - 0) + f(0) = 3x - 1 $$
:::

::: conclusion 1
La tangente au point d'abscisse $0$ a pour équation $y = 3x - 1$.
:::

::: question 2 Dérivabilité en un point
Soit $f(x) = x\sqrt{x}$ sur $[0 ; +\infty[$. Étudier la dérivabilité de $f$ en $0$ et interpréter.
:::

::: etape 2.1 Correction
Pour $h > 0$ :
$$ \frac{f(h) - f(0)}{h} = \frac{h\sqrt{h}}{h} = \sqrt{h} \to 0 $$
:::

::: conclusion 2
$f$ est dérivable à droite en $0$ avec $f'(0) = 0$ : la courbe a une demi-tangente horizontale à l'origine.
:::

::: question 3 Tableau de variations
Soit $g(x) = \dfrac{x^2}{x - 1}$ sur $\R \setminus \{1\}$.
1. Calculer $g'(x)$ et étudier son signe.
2. Dresser le tableau de variations de $g$ (on admet les limites).
:::

::: etape 3.1 Correction
1.
$$ g'(x) &= \frac{2x(x - 1) - x^2}{(x - 1)^2} \\ &= \frac{x^2 - 2x}{(x - 1)^2} \\ &= \frac{x(x - 2)}{(x - 1)^2} $$
@pause
Le dénominateur est positif : $g'$ a le signe de $x(x - 2)$, positif hors de $[0 ; 2]$ et négatif entre $0$ et $2$. $g(0) = 0$ et $g(2) = 4$.
@pause
2.
@tableau
x: -\infty ; 0 ; 1 ; 2 ; +\infty
signe g'(x): + ; 0 ; - ; || ; - ; 0 ; +
variation g(x): b:-\infty ; h:0 ; b:-\infty || h:+\infty ; b:4 ; h:+\infty
@fin
:::

::: conclusion 3
$g$ a un maximum local $0$ en $x = 0$ et un minimum local $4$ en $x = 2$.
:::

::: question 4 Accroissements finis
Montrer que, pour tout $x \ge 0$, $\sqrt{1 + x} \le 1 + \dfrac{x}{2}$.
:::

::: etape 4.1 Correction
Soit $f(t) = \sqrt{1 + t}$ sur $[0 ; x]$. $f'(t) = \dfrac{1}{2\sqrt{1 + t}}$, et pour $t \ge 0$, $\sqrt{1 + t} \ge 1$, donc $0 < f'(t) \le \dfrac{1}{2}$.
@pause
L'inégalité des accroissements finis donne :
$$ f(x) - f(0) \le \frac{1}{2}(x - 0) \quad \text{soit} \quad \sqrt{1 + x} - 1 \le \frac{x}{2} $$
:::

::: conclusion 4
Pour tout $x \ge 0$, $\sqrt{1 + x} \le 1 + \dfrac{x}{2}$.
:::
