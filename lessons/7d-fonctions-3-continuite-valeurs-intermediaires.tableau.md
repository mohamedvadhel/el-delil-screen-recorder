---
id: 7d-fonctions-3
titre: Généralités sur les fonctions 3 · Continuité et théorème des valeurs intermédiaires
chapitre: Généralités sur les fonctions
niveau: 7e D (sciences de la nature)
---

::: definition 1 Continuité en un point
Soit $f$ définie sur un intervalle $I$ contenant $a$. $f$ est **continue en $a$** si :
$$ \lim_{x \to a} f(x) = f(a) $$
@pause
$f$ est **continue sur $I$** si elle est continue en chaque point de $I$. Graphiquement, on trace sa courbe sur $I$ **sans lever le crayon**.
:::

::: propriete 1 Fonctions continues usuelles
- Les polynômes, $\sin$ et $\cos$ sont continus sur $\R$.
- Les fonctions rationnelles et $x \mapsto \sqrt{x}$ sont continues sur chaque intervalle de leur ensemble de définition.
- Sommes, produits, quotients (dénominateur non nul) et composées de fonctions continues sont continues.
@pause
Une fonction **dérivable** sur $I$ est **continue** sur $I$. La réciproque est fausse : $x \mapsto |x|$ est continue en $0$ mais pas dérivable en $0$.
:::

::: exemple 1 Continuité d'une fonction définie par morceaux
Soit $f(x) = x^2 + 1$ si $x \le 1$ et $f(x) = 3x - 1$ si $x > 1$.
@pause
Sur $]-\infty ; 1[$ et sur $]1 ; +\infty[$, $f$ est un polynôme, donc continue. En $1$ :
$$ \lim_{x \to 1^-} f(x) = 2 = f(1) \qquad \lim_{x \to 1^+} f(x) = 3 \times 1 - 1 = 2 $$
@pause
Les deux limites valent $f(1) = 2$ : $f$ est continue en $1$, donc sur $\R$.
:::

::: definition 2 Prolongement par continuité
Si $f$ n'est pas définie en $a$ mais $\lim\limits_{x \to a} f(x) = \ell$ (réel), la fonction $g$ égale à $f$ hors de $a$ et telle que $g(a) = \ell$ est continue en $a$. On l'appelle le **prolongement par continuité** de $f$ en $a$.
:::

::: theoreme 1 Théorème des valeurs intermédiaires
Soit $f$ **continue** sur un intervalle $[a ; b]$. Pour tout réel $k$ compris entre $f(a)$ et $f(b)$, l'équation
$$ f(x) = k $$
admet **au moins une** solution dans $[a ; b]$.
@pause
Le théorème garantit l'existence d'une solution, mais pas son unicité.
:::

::: etape A1 Une droite horizontale coupe la courbe
On trace $f(x) = x^3 - 3x$ sur $[-2 ; 2]$, avec $f(-2) = -2$ et $f(2) = 2$. La droite horizontale a pour équation $y = k$.
@pause
Le point $M$ parcourt la courbe : la mesure $f(x) - k$ change de signe chaque fois que $M$ traverse la droite.
> prof: Pour k = 1, la mesure s'annule trois fois (x ≈ −1,53, x ≈ −0,35 et x ≈ 1,88) : le théorème promet au moins une solution, il y en a trois. Passer k à 2 puis à −2 : les solutions se rejoignent en un point de contact. La pause tombe en x = 0, où f(x) − k = −k.
@animation
modele: libre
titre: Valeurs intermédiaires
variable: x ; -2 ; 2 ; Abscisse de M
param: k ; -2 ; 2 ; 0.5 ; 1
ligne: -2.3 ; 0 ; 2.3 ; 0
ligne: 0 ; -2.5 ; 0 ; 2.5
ligne: -2.3 ; k ; 2.3 ; k
ligne: -2 ; -2 ; -1.75 ; -0.109 ; -1.5 ; 1.12 ; -1.25 ; 1.8 ; -1 ; 2 ; -0.75 ; 1.83 ; -0.5 ; 1.38 ; -0.25 ; 0.734 ; 0 ; 0 ; 0.25 ; -0.734 ; 0.5 ; -1.38 ; 0.75 ; -1.83 ; 1 ; -2 ; 1.25 ; -1.8 ; 1.5 ; -1.12 ; 1.75 ; 0.109 ; 2 ; 2
relation: x ; t
point: M ; x ; x^3-3*x
point: H ; x ; k
segment: H ; M
mesure: diff ; x^3-3*x-k
notation: f(x)-k
repere: 0
@fin
:::

::: theoreme 2 Cas d'une fonction strictement monotone
Si $f$ est **continue** et **strictement monotone** sur $[a ; b]$, alors pour tout $k$ compris entre $f(a)$ et $f(b)$, l'équation $f(x) = k$ admet une **unique** solution dans $[a ; b]$.
@pause
Ce résultat s'étend aux intervalles ouverts ou infinis, en remplaçant $f(a)$ et $f(b)$ par les limites de $f$ aux bornes.
:::

::: methode 1 Encadrer une solution
1. On justifie la **continuité** et la **stricte monotonie** (avec le signe de la dérivée).
2. On calcule les **valeurs** ou les **limites** aux bornes et on vérifie que $k$ est entre elles.
3. On encadre la solution $\alpha$ par **balayage** (tableau de valeurs avec un pas de $0{,}1$, puis $0{,}01$) ou par **dichotomie** (on coupe l'intervalle en deux et on garde la moitié où $f(x) - k$ change de signe).
:::

::: exemple 2 L'équation x³ + x − 1 = 0
Soit $f(x) = x^3 + x - 1$. $f$ est continue sur $[0 ; 1]$ et $f'(x) = 3x^2 + 1 > 0$, donc $f$ est strictement croissante.
@pause
$f(0) = -1 < 0$ et $f(1) = 1 > 0$ : l'équation $f(x) = 0$ a une unique solution $\alpha$ dans $[0 ; 1]$.
@pause
Par balayage : $f(0{,}6) = -0{,}184$ et $f(0{,}7) = 0{,}043$, donc $0{,}6 < \alpha < 0{,}7$.
@courbe
x: -0.5 ; 1.5
y: -1.5 ; 2
repere: orthonorme
grille: oui
fonction: x^3 + x - 1 | \mathcal{C}_f
lecture: y = 0 | \alpha
@fin
:::

::: conclusion À retenir
- $f$ continue en $a$ : $\lim\limits_{x \to a} f(x) = f(a)$ ; dérivable implique continue.
- Valeurs intermédiaires : $f$ continue sur $[a ; b]$ et $k$ entre $f(a)$ et $f(b)$ donnent au moins une solution de $f(x) = k$.
- Avec la stricte monotonie en plus, la solution est unique.
- On encadre la solution par balayage ou par dichotomie.
:::

::: question 1 Continuité en un point
Soit $f(x) = \dfrac{x^2 - 1}{x - 1}$ pour $x \ne 1$.
1. Calculer $\lim\limits_{x \to 1} f(x)$.
2. Peut-on prolonger $f$ par continuité en $1$ ?
:::

::: etape 1.1 Correction
1. Pour $x \ne 1$ :
$$ f(x) = \frac{(x - 1)(x + 1)}{x - 1} = x + 1 $$
donc $\lim\limits_{x \to 1} f(x) = 2$.
@pause
2. La limite est finie : on pose $g(x) = f(x)$ pour $x \ne 1$ et $g(1) = 2$. Alors $g(x) = x + 1$ pour tout $x$, qui est continue.
:::

::: conclusion 1
$\lim\limits_{x \to 1} f(x) = 2$, et le prolongement par continuité de $f$ en $1$ est $x \mapsto x + 1$.
:::

::: question 2 Une fonction par morceaux
Soit $f(x) = x^2 - 2$ si $x < 2$ et $f(x) = \dfrac{x}{2} + 1$ si $x \ge 2$. $f$ est-elle continue en $2$ ?
:::

::: etape 2.1 Correction
$f(2) = \dfrac{2}{2} + 1 = 2$ et $\lim\limits_{x \to 2^+} f(x) = 2$.
@pause
$\lim\limits_{x \to 2^-} f(x) = 4 - 2 = 2$.
:::

::: conclusion 2
Les limites à gauche et à droite valent $f(2) = 2$ : $f$ est continue en $2$.
:::

::: question 3 Solution unique et encadrement
Montrer que l'équation $x^3 + 3x = 5$ a une unique solution $\alpha$ dans $\R$, et donner un encadrement de $\alpha$ d'amplitude $0{,}1$.
:::

::: etape 3.1 Correction
Soit $f(x) = x^3 + 3x$. $f$ est continue sur $\R$ et $f'(x) = 3x^2 + 3 > 0$ : $f$ est strictement croissante.
@pause
$\lim\limits_{x \to -\infty} f(x) = -\infty$ et $\lim\limits_{x \to +\infty} f(x) = +\infty$ : $5$ est entre ces limites, l'équation a une unique solution.
@pause
$f(1) = 4 < 5$ et $f(2) = 14 > 5$, donc $1 < \alpha < 2$. Puis $f(1{,}1) = 4{,}631$ et $f(1{,}2) = 5{,}328$.
:::

::: conclusion 3
L'équation a une unique solution $\alpha$, avec $1{,}1 < \alpha < 1{,}2$.
:::

::: question 4 L'équation cos x = x
Montrer que l'équation $\cos x = x$ a une unique solution dans $\left[0 ; \dfrac{\pi}{2}\right]$.
:::

::: etape 4.1 Correction
On pose $g(x) = \cos x - x$, continue sur $\left[0 ; \dfrac{\pi}{2}\right]$.
@pause
$g'(x) = -\sin x - 1 < 0$ sur $\left[0 ; \dfrac{\pi}{2}\right]$, car $\sin x \ge 0$ : $g$ est strictement décroissante.
@pause
$g(0) = 1 > 0$ et $g\left(\dfrac{\pi}{2}\right) = -\dfrac{\pi}{2} < 0$.
:::

::: conclusion 4
$g(x) = 0$, c'est-à-dire $\cos x = x$, a une unique solution dans $\left[0 ; \dfrac{\pi}{2}\right]$ (elle vaut environ $0{,}74$).
:::
