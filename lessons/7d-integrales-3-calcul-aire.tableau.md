---
id: 7d-integrales-3
titre: Primitives et calcul intégral 3 · Calcul d'aires
chapitre: Primitives et calcul intégral
niveau: 7e D (sciences de la nature)
---

::: rappel Unité d'aire
Dans un repère orthogonal $(O ; \vec{\imath}, \vec{\jmath})$, l'**unité d'aire** (u.a.) est l'aire du rectangle construit sur $\vec{\imath}$ et $\vec{\jmath}$.
@pause
Si $\|\vec{\imath}\| = 2$ cm et $\|\vec{\jmath}\| = 3$ cm, alors $1 \text{ u.a.} = 2 \times 3 = 6 \text{ cm}^2$.
:::

::: propriete 1 Aire entre une courbe et l'axe des abscisses
Soit $f$ continue sur $[a ; b]$ avec $a < b$, et $\mathcal{A}$ l'aire du domaine compris entre la courbe, l'axe des abscisses et les droites $x = a$ et $x = b$.
- Si $f \ge 0$ sur $[a ; b]$ : $\mathcal{A} = \displaystyle\int_a^b f(x)\,dx$.
- Si $f \le 0$ sur $[a ; b]$ : $\mathcal{A} = -\displaystyle\int_a^b f(x)\,dx$.
@pause
- Si $f$ change de signe, on **découpe** l'intervalle aux points où $f$ s'annule et on additionne les aires de chaque morceau.
@pause
Dans tous les cas : $\mathcal{A} = \displaystyle\int_a^b |f(x)|\,dx$.
:::

::: exemple 1 Une fonction qui change de signe
Calculons l'aire entre la courbe de $f(x) = x^2 - 1$, l'axe des abscisses et les droites $x = 0$ et $x = 2$.
@pause
$f \le 0$ sur $[0 ; 1]$ et $f \ge 0$ sur $[1 ; 2]$ :
$$ \mathcal{A} = -\int_0^1 (x^2 - 1)\,dx + \int_1^2 (x^2 - 1)\,dx $$
@pause
$$ = -\left[\frac{x^3}{3} - x\right]_0^1 + \left[\frac{x^3}{3} - x\right]_1^2 = \frac{2}{3} + \left(\frac{2}{3} + \frac{2}{3}\right) = 2 \text{ u.a.} $$
@pause
Le calcul direct $\displaystyle\int_0^2 (x^2 - 1)\,dx = \frac{2}{3}$ donne l'aire **algébrique**, pas l'aire.
:::

::: propriete 2 Aire entre deux courbes
Si $f$ et $g$ sont continues sur $[a ; b]$ avec $f \ge g$, l'aire du domaine compris entre les deux courbes et les droites $x = a$ et $x = b$ vaut :
$$ \mathcal{A} = \int_a^b \left(f(x) - g(x)\right)dx $$
@pause
On met toujours la fonction **du dessus** en premier. Si les courbes se croisent, on découpe aux points d'intersection.
:::

::: methode 1 Calculer une aire
1. Faire un **croquis** des courbes.
2. Trouver les **points d'intersection** (résoudre $f(x) = g(x)$ ou $f(x) = 0$).
3. Étudier le **signe** de $f - g$ (ou de $f$) sur chaque morceau.
4. Calculer les intégrales, puis convertir en $\text{cm}^2$ si on le demande.
:::

::: etape A1 Balayer le domaine entre deux courbes
On trace $y = x$ et $y = x^2$ sur $[0 ; 1]$. La droite est au-dessus de la parabole. Le segment vertical balaie le domaine de gauche à droite.
@pause
La mesure donne l'aire déjà balayée : $\mathcal{A}(x) = \displaystyle\int_0^x (t - t^2)\,dt = \frac{x^2}{2} - \frac{x^3}{3}$.
> prof: Le dessin est agrandi quatre fois. La pause est à la fin du balayage : l'aire totale vaut 1/2 − 1/3 = 1/6 ≈ 0,167 u.a. Faire remarquer que l'aire augmente vite au milieu, là où le segment est le plus long.
@animation
modele: libre
titre: Aire entre deux courbes
variable: x ; 0 ; 1 ; Abscisse du segment
ligne: -0.4 ; 0 ; 4.6 ; 0
ligne: 0 ; -0.4 ; 0 ; 4.6
ligne: 0 ; 0 ; 4 ; 4
ligne: 0 ; 0 ; 0.4 ; 0.04 ; 0.8 ; 0.16 ; 1.2 ; 0.36 ; 1.6 ; 0.64 ; 2 ; 1 ; 2.4 ; 1.44 ; 2.8 ; 1.96 ; 3.2 ; 2.56 ; 3.6 ; 3.24 ; 4 ; 4
relation: x ; t
ligne: 4*x ; 4*x ; 4*x ; 4*x^2
point: M ; 4*x ; 4*x^2
mesure: aire ; x^2/2-x^3/3
notation: \mathcal{A}(x)
repere: 1
@fin
:::

::: conclusion À retenir
- $f \ge 0$ : $\mathcal{A} = \displaystyle\int_a^b f$ ; $f \le 0$ : $\mathcal{A} = -\displaystyle\int_a^b f$ ; sinon on découpe là où $f$ s'annule.
- Entre deux courbes avec $f \ge g$ : $\mathcal{A} = \displaystyle\int_a^b (f - g)$.
- L'aire est toujours positive ; l'intégrale peut être négative.
- On convertit avec l'unité d'aire : $\|\vec{\imath}\| \times \|\vec{\jmath}\|$.
:::

::: question 1 Aire sous une parabole
Calculer l'aire du domaine compris entre la courbe de $f(x) = 4 - x^2$ et l'axe des abscisses.
:::

::: etape 1.1 Correction
$f(x) = 0 \iff x = -2$ ou $x = 2$, et $f \ge 0$ sur $[-2 ; 2]$.
@pause
$f$ est paire :
$$ \mathcal{A} = 2\int_0^2 (4 - x^2)\,dx = 2\left[4x - \frac{x^3}{3}\right]_0^2 = 2\left(8 - \frac{8}{3}\right) = \frac{32}{3} $$
:::

::: conclusion 1
$\mathcal{A} = \dfrac{32}{3}$ u.a.
:::

::: question 2 Aire entre une parabole et une droite
Calculer l'aire du domaine compris entre la parabole $y = x^2$ et la droite $y = 2x$. Le repère a pour unités $2$ cm sur chaque axe : donner l'aire en $\text{cm}^2$.
:::

::: etape 2.1 Correction
$x^2 = 2x \iff x(x - 2) = 0 \iff x = 0$ ou $x = 2$. Sur $[0 ; 2]$, $2x - x^2 = x(2 - x) \ge 0$ : la droite est au-dessus.
@pause
$$ \mathcal{A} = \int_0^2 (2x - x^2)\,dx = \left[x^2 - \frac{x^3}{3}\right]_0^2 = 4 - \frac{8}{3} = \frac{4}{3} \text{ u.a.} $$
@pause
$1 \text{ u.a.} = 2 \times 2 = 4 \text{ cm}^2$.
:::

::: conclusion 2
$\mathcal{A} = \dfrac{4}{3}$ u.a., soit $\dfrac{16}{3} \approx 5{,}33 \text{ cm}^2$.
:::

::: question 3 Une fonction négative
Calculer l'aire du domaine compris entre la courbe de $f(x) = x^3 - x$, l'axe des abscisses et les droites $x = -1$ et $x = 1$.
:::

::: etape 3.1 Correction
$f(x) = x(x - 1)(x + 1)$ : $f \ge 0$ sur $[-1 ; 0]$ et $f \le 0$ sur $[0 ; 1]$. $f$ est impaire, donc les deux morceaux ont la même aire.
@pause
$$ \mathcal{A} = 2 \times \left(-\int_0^1 (x^3 - x)\,dx\right) = -2\left[\frac{x^4}{4} - \frac{x^2}{2}\right]_0^1 = -2\left(-\frac{1}{4}\right) = \frac{1}{2} $$
@pause
Alors que $\displaystyle\int_{-1}^{1} (x^3 - x)\,dx = 0$.
:::

::: conclusion 3
$\mathcal{A} = \dfrac{1}{2}$ u.a.
:::

::: question 4 Entre deux courbes trigonométriques
Calculer l'aire du domaine compris entre les courbes de $\cos$ et de $\sin$ sur $\left[0 ; \dfrac{\pi}{4}\right]$.
:::

::: etape 4.1 Correction
Sur $\left[0 ; \dfrac{\pi}{4}\right]$, $\cos x \ge \sin x$.
@pause
$$ \mathcal{A} &= \int_0^{\pi/4} (\cos x - \sin x)\,dx \\ &= \left[\sin x + \cos x\right]_0^{\pi/4} \\ &= \frac{\sqrt{2}}{2} + \frac{\sqrt{2}}{2} - 1 $$
:::

::: conclusion 4
$\mathcal{A} = \sqrt{2} - 1 \approx 0{,}41$ u.a.
:::
