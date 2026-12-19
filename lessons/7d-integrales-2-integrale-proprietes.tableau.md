---
id: 7d-integrales-2
titre: Primitives et calcul intégral 2 · Intégrale et propriétés
chapitre: Primitives et calcul intégral
niveau: 7e D (sciences de la nature)
---

::: etape A1 Des rectangles sous une parabole
On veut l'aire du domaine compris entre la parabole $y = x^2$, l'axe des abscisses et les droites $x = 0$ et $x = 1$.
@pause
On découpe $[0 ; 1]$ en $n$ bandes de même largeur $\dfrac{1}{n}$ et on construit sur chacune un rectangle dont la hauteur est la valeur de $x^2$ au bord droit. La somme de leurs aires vaut :
$$ S_n = \frac{1}{n}\left[\left(\frac{1}{n}\right)^2 + \left(\frac{2}{n}\right)^2 + \dots + \left(\frac{n}{n}\right)^2\right] = \frac{(n + 1)(2n + 1)}{6n^2} $$
@pause
Quand $n$ augmente, $S_n$ diminue vers $\dfrac{1}{3}$ : l'aire cherchée vaut $\dfrac{1}{3}$ unité d'aire.
> prof: Le dessin est agrandi quatre fois (le carré unité a 4 carreaux de côté). n augmente d'une unité à chaque pas, jusqu'à 10 ; le graphique montre S_n en fonction de n. La pause tombe sur n = 5, où S₅ = 0,44. La formule de S_n vient de la somme des carrés démontrée par récurrence au chapitre des suites.
@animation
modele: libre
titre: Somme de rectangles
variable: n ; 1 ; 10 ; Nombre de rectangles ; discret
ligne: -0.4 ; 0 ; 4.6 ; 0
ligne: 0 ; -0.4 ; 0 ; 4.6
relation: n ; t
relation: va ; (abs(n-1)-abs(n-1-1)+1)/2
relation: vb ; (abs(n-2)-abs(n-2-1)+1)/2
relation: vc ; (abs(n-3)-abs(n-3-1)+1)/2
relation: vd ; (abs(n-4)-abs(n-4-1)+1)/2
relation: ve ; (abs(n-5)-abs(n-5-1)+1)/2
relation: vf ; (abs(n-6)-abs(n-6-1)+1)/2
relation: vg ; (abs(n-7)-abs(n-7-1)+1)/2
relation: vh ; (abs(n-8)-abs(n-8-1)+1)/2
relation: vi ; (abs(n-9)-abs(n-9-1)+1)/2
ligne: 0 ; 0 ; 0 ; 4*(1/n)^2 ; 4/n ; 4*(1/n)^2 ; 4/n ; 0
ligne: 4*va/n ; 0 ; 4*va/n ; 4*va*(2/n)^2 ; 8*va/n ; 4*va*(2/n)^2 ; 8*va/n ; 0
ligne: 8*vb/n ; 0 ; 8*vb/n ; 4*vb*(3/n)^2 ; 12*vb/n ; 4*vb*(3/n)^2 ; 12*vb/n ; 0
ligne: 12*vc/n ; 0 ; 12*vc/n ; 4*vc*(4/n)^2 ; 16*vc/n ; 4*vc*(4/n)^2 ; 16*vc/n ; 0
ligne: 16*vd/n ; 0 ; 16*vd/n ; 4*vd*(5/n)^2 ; 20*vd/n ; 4*vd*(5/n)^2 ; 20*vd/n ; 0
ligne: 20*ve/n ; 0 ; 20*ve/n ; 4*ve*(6/n)^2 ; 24*ve/n ; 4*ve*(6/n)^2 ; 24*ve/n ; 0
ligne: 24*vf/n ; 0 ; 24*vf/n ; 4*vf*(7/n)^2 ; 28*vf/n ; 4*vf*(7/n)^2 ; 28*vf/n ; 0
ligne: 28*vg/n ; 0 ; 28*vg/n ; 4*vg*(8/n)^2 ; 32*vg/n ; 4*vg*(8/n)^2 ; 32*vg/n ; 0
ligne: 32*vh/n ; 0 ; 32*vh/n ; 4*vh*(9/n)^2 ; 36*vh/n ; 4*vh*(9/n)^2 ; 36*vh/n ; 0
ligne: 36*vi/n ; 0 ; 36*vi/n ; 4*vi*(10/n)^2 ; 40*vi/n ; 4*vi*(10/n)^2 ; 40*vi/n ; 0
ligne: 0 ; 0 ; 0.4 ; 0.04 ; 0.8 ; 0.16 ; 1.2 ; 0.36 ; 1.6 ; 0.64 ; 2 ; 1 ; 2.4 ; 1.44 ; 2.8 ; 1.96 ; 3.2 ; 2.56 ; 3.6 ; 3.24 ; 4 ; 4
point: A ; 4 ; 4
mesure: somme ; (n+1)*(2*n+1)/(6*n^2)
notation: S_n
courbe: oui
repere: 5
@fin
:::

::: definition 1 Intégrale d'une fonction continue
Soit $f$ continue sur un intervalle $I$, $a$ et $b$ deux réels de $I$, et $F$ une primitive de $f$ sur $I$. L'**intégrale** de $f$ de $a$ à $b$ est le réel :
$$ \int_a^b f(x)\,dx = \left[F(x)\right]_a^b = F(b) - F(a) $$
@pause
Ce nombre ne dépend pas de la primitive choisie : la constante $C$ disparaît dans la différence.
@pause
La variable est **muette** : $\displaystyle\int_a^b f(x)\,dx = \int_a^b f(t)\,dt$.
:::

::: propriete 1 Interprétation graphique
Si $f$ est continue et **positive** sur $[a ; b]$ avec $a \le b$, $\displaystyle\int_a^b f(x)\,dx$ est l'**aire**, en unités d'aire, du domaine limité par la courbe, l'axe des abscisses et les droites $x = a$ et $x = b$.
@pause
Pour $f(x) = x^2$ sur $[0 ; 1]$ : $\displaystyle\int_0^1 x^2\,dx = \left[\frac{x^3}{3}\right]_0^1 = \frac{1}{3}$, comme dans l'activité.
:::

::: etape A2 L'intégrale comme aire algébrique
La courbe affichée est celle de $I(x) = \displaystyle\int_{x_0}^{x} f(t)\,dt$ pour un polynôme $f$. Les parties où $f$ est positive comptent positivement, celles où elle est négative comptent négativement.
> prof: Avec f(x) = x² − 1 et x₀ = 0, l'intégrale commence par diminuer (f négative sur [0 ; 1]) puis augmente. Faire repérer que I'(x) = f(x).
@animation
modele: integrale | a=0 ; b=1 ; c=0 ; d=-1 ; base=0
@fin
:::

::: propriete 2 Propriétés algébriques
$f$ et $g$ sont continues sur $I$ ; $a$, $b$, $c$ sont dans $I$ ; $\alpha$ et $\beta$ sont réels.
$$
\int_a^a f(x)\,dx &= 0 \qquad \int_b^a f(x)\,dx = -\int_a^b f(x)\,dx \\
\int_a^b f(x)\,dx + \int_b^c f(x)\,dx &= \int_a^c f(x)\,dx \quad \text{(relation de Chasles)} \\
\int_a^b \left(\alpha f(x) + \beta g(x)\right)dx &= \alpha\int_a^b f(x)\,dx + \beta\int_a^b g(x)\,dx \quad \text{(linéarité)}
$$
:::

::: propriete 3 Intégrale et inégalités
On suppose $a \le b$.
- **Positivité** : si $f \ge 0$ sur $[a ; b]$, alors $\displaystyle\int_a^b f(x)\,dx \ge 0$.
- **Ordre** : si $f \le g$ sur $[a ; b]$, alors $\displaystyle\int_a^b f(x)\,dx \le \int_a^b g(x)\,dx$.
@pause
- **Inégalité de la moyenne** : si $m \le f(x) \le M$ sur $[a ; b]$, alors
$$ m(b - a) \le \int_a^b f(x)\,dx \le M(b - a) $$
@pause
Attention à l'ordre des bornes : ces propriétés demandent $a \le b$.
:::

::: propriete 4 Parité et périodicité
- Si $f$ est **paire** : $\displaystyle\int_{-a}^{a} f(x)\,dx = 2\int_0^a f(x)\,dx$.
- Si $f$ est **impaire** : $\displaystyle\int_{-a}^{a} f(x)\,dx = 0$.
- Si $f$ est **$T$-périodique** : $\displaystyle\int_a^{a+T} f(x)\,dx = \int_0^T f(x)\,dx$ pour tout $a$.
:::

::: exemple 1 Calculer des intégrales
1. $\displaystyle\int_1^2 (3x^2 - 2x)\,dx = \left[x^3 - x^2\right]_1^2 = (8 - 4) - (1 - 1) = 4$
@pause
2. $\displaystyle\int_0^{\pi/2} \cos x\,dx = \left[\sin x\right]_0^{\pi/2} = 1 - 0 = 1$
@pause
3. $\displaystyle\int_{-2}^{2} x^3\cos x\,dx = 0$, car $x \mapsto x^3\cos x$ est impaire.
:::

::: conclusion À retenir
- $\displaystyle\int_a^b f(x)\,dx = F(b) - F(a)$ où $F$ est une primitive de $f$.
- Si $f \ge 0$ et $a \le b$, c'est l'aire sous la courbe en unités d'aire.
- Chasles, linéarité ; pour $a \le b$ : positivité, ordre, inégalité de la moyenne.
- Fonction impaire sur $[-a ; a]$ : intégrale nulle ; paire : deux fois l'intégrale sur $[0 ; a]$.
:::

::: question 1 Calcul direct
Calculer :
1. $I = \displaystyle\int_0^1 (x^3 + 2x - 1)\,dx$
2. $J = \displaystyle\int_1^4 \frac{1}{\sqrt{x}}\,dx$
3. $K = \displaystyle\int_0^{\pi} \sin(2x)\,dx$
:::

::: etape 1.1 Correction
1. $I = \left[\dfrac{x^4}{4} + x^2 - x\right]_0^1 = \dfrac{1}{4} + 1 - 1 = \dfrac{1}{4}$.
@pause
2. $J = \left[2\sqrt{x}\right]_1^4 = 4 - 2 = 2$.
@pause
3. $K = \left[-\dfrac{1}{2}\cos(2x)\right]_0^{\pi} = -\dfrac{1}{2} + \dfrac{1}{2} = 0$.
:::

::: conclusion 1
$I = \dfrac{1}{4}$, $J = 2$ et $K = 0$.
:::

::: question 2 Relation de Chasles
Soit $f(x) = |x - 1|$. Calculer $\displaystyle\int_0^3 f(x)\,dx$.
:::

::: etape 2.1 Correction
$f(x) = 1 - x$ sur $[0 ; 1]$ et $f(x) = x - 1$ sur $[1 ; 3]$. Avec Chasles :
$$ \int_0^3 f(x)\,dx = \int_0^1 (1 - x)\,dx + \int_1^3 (x - 1)\,dx $$
@pause
$$ = \left[x - \frac{x^2}{2}\right]_0^1 + \left[\frac{x^2}{2} - x\right]_1^3 = \frac{1}{2} + \left(\frac{3}{2} + \frac{1}{2}\right) = \frac{5}{2} $$
:::

::: conclusion 2
$\displaystyle\int_0^3 |x - 1|\,dx = \dfrac{5}{2}$.
:::

::: question 3 Encadrer une intégrale
Sans calculer de primitive, montrer que $\dfrac{1}{2} \le \displaystyle\int_0^1 \frac{1}{1 + x^2}\,dx \le 1$.
:::

::: etape 3.1 Correction
Pour $0 \le x \le 1$ : $1 \le 1 + x^2 \le 2$, donc $\dfrac{1}{2} \le \dfrac{1}{1 + x^2} \le 1$.
@pause
L'inégalité de la moyenne avec $b - a = 1$ donne le résultat.
:::

::: conclusion 3
$\dfrac{1}{2} \le \displaystyle\int_0^1 \frac{1}{1 + x^2}\,dx \le 1$ (la valeur exacte est $\dfrac{\pi}{4} \approx 0{,}785$).
:::

::: question 4 Symétries
Calculer $A = \displaystyle\int_{-1}^{1} (x^5 - 3x^3 + x^2)\,dx$.
:::

::: etape 4.1 Correction
$x \mapsto x^5 - 3x^3$ est impaire : son intégrale sur $[-1 ; 1]$ est nulle.
@pause
$x \mapsto x^2$ est paire : $\displaystyle\int_{-1}^{1} x^2\,dx = 2\int_0^1 x^2\,dx = \frac{2}{3}$.
:::

::: conclusion 4
$A = \dfrac{2}{3}$.
:::
