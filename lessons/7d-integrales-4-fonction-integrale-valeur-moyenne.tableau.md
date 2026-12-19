---
id: 7d-integrales-4
titre: Primitives et calcul intégral 4 · Fonction définie par une intégrale et valeur moyenne
chapitre: Primitives et calcul intégral
niveau: 7e D (sciences de la nature)
---

::: theoreme 1 La primitive qui s'annule en a
Soit $f$ continue sur un intervalle $I$ et $a \in I$. La fonction
$$ F(x) = \int_a^x f(t)\,dt $$
est **la primitive de $f$ sur $I$ qui s'annule en $a$** :
$$ F'(x) = f(x) \qquad F(a) = 0 $$
@pause
On peut donc étudier $F$ **sans connaître de formule** pour elle : ses variations se lisent sur le **signe de $f$**.
:::

::: exemple 1 Étudier une fonction définie par une intégrale
Soit $F(x) = \displaystyle\int_0^x \frac{1}{1 + t^2}\,dt$ sur $\R$. On ne connaît pas de primitive de $\dfrac{1}{1 + t^2}$ avec les fonctions du cours.
@pause
$F'(x) = \dfrac{1}{1 + x^2} > 0$ : $F$ est strictement croissante sur $\R$, et $F(0) = 0$.
@pause
Donc $F(x) > 0$ pour $x > 0$ et $F(x) < 0$ pour $x < 0$. La tangente à l'origine a pour équation $y = x$, car $F'(0) = 1$.
:::

::: definition 1 Valeur moyenne
Soit $f$ continue sur $[a ; b]$ avec $a < b$. La **valeur moyenne** de $f$ sur $[a ; b]$ est le réel :
$$ \mu = \frac{1}{b - a}\int_a^b f(x)\,dx $$
@pause
Si $f$ est positive, le rectangle de base $[a ; b]$ et de hauteur $\mu$ a **la même aire** que le domaine sous la courbe.
@pause
En physique : la vitesse moyenne sur $[t_1 ; t_2]$ est la valeur moyenne de la vitesse, c'est-à-dire la distance parcourue divisée par la durée.
:::

::: etape A1 La hauteur moyenne de l'arche de sinus
On trace $y = \sin x$ sur $[0 ; \pi]$. Pour une borne $x$ qui avance, la droite horizontale est à la hauteur de la valeur moyenne de $\sin$ sur $[0 ; x]$ :
$$ \mu(x) = \frac{1}{x}\int_0^x \sin t\,dt = \frac{1 - \cos x}{x} $$
@pause
Sur l'arche entière, $\mu(\pi) = \dfrac{2}{\pi} \approx 0{,}64$.
> prof: Le dessin est agrandi deux fois. La pause tombe à la fin, avec x ≈ π : la mesure vaut environ 0,64. Faire remarquer que la moyenne reste toujours entre le minimum et le maximum de sin sur [0 ; x].
@animation
modele: libre
titre: Valeur moyenne
variable: x ; 0.01 ; 3.14 ; Borne x
ligne: -0.2 ; 0 ; 6.8 ; 0
ligne: 0 ; -0.2 ; 0 ; 2.4
ligne: 0 ; 0 ; 0.524 ; 0.518 ; 1.048 ; 1 ; 1.57 ; 1.414 ; 2.1 ; 1.732 ; 2.62 ; 1.932 ; 3.14 ; 2 ; 3.66 ; 1.932 ; 4.18 ; 1.732 ; 4.72 ; 1.414 ; 5.24 ; 1 ; 5.76 ; 0.518 ; 6.28 ; 0
relation: x ; t
relation: m ; (1-cos(x))/x
point: M ; 2*x ; 2*sin(x)
ligne: 0 ; 2*(m) ; 2*(x) ; 2*(m) ; 2*(x) ; 0
mesure: moyenne ; m
notation: \mu(x)
repere: 3.14
@fin
:::

::: propriete 1 Encadrement de la valeur moyenne
Si $m \le f(x) \le M$ sur $[a ; b]$, alors $m \le \mu \le M$ : c'est l'inégalité de la moyenne divisée par $b - a$.
:::

::: conclusion À retenir
- $F(x) = \displaystyle\int_a^x f(t)\,dt$ est la primitive de $f$ qui s'annule en $a$ : $F' = f$.
- On étudie ses variations avec le signe de $f$, même sans formule pour $F$.
- Valeur moyenne : $\mu = \dfrac{1}{b - a}\displaystyle\int_a^b f(x)\,dx$, comprise entre le minimum et le maximum de $f$.
:::

::: question 1 Une fonction intégrale
Soit $F(x) = \displaystyle\int_0^x \sqrt{1 + t^2}\,dt$.
1. Étudier le sens de variation de $F$ sur $\R$.
2. Montrer que $F(x) \ge x$ pour tout $x \ge 0$.
:::

::: etape 1.1 Correction
1. $F'(x) = \sqrt{1 + x^2} > 0$ : $F$ est strictement croissante sur $\R$.
@pause
2. Pour $t \ge 0$, $\sqrt{1 + t^2} \ge 1$. Pour $x \ge 0$, par ordre :
$$ \int_0^x \sqrt{1 + t^2}\,dt \ge \int_0^x 1\,dt = x $$
:::

::: conclusion 1
$F$ est strictement croissante sur $\R$, et $F(x) \ge x$ pour tout $x \ge 0$.
:::

::: question 2 Calculer une valeur moyenne
Calculer la valeur moyenne de $f(x) = x^2$ sur $[0 ; 3]$.
:::

::: etape 2.1 Correction
$$ \mu = \frac{1}{3 - 0}\int_0^3 x^2\,dx = \frac{1}{3}\left[\frac{x^3}{3}\right]_0^3 = \frac{1}{3} \times 9 = 3 $$
:::

::: conclusion 2
La valeur moyenne de $x^2$ sur $[0 ; 3]$ vaut $3$.
:::

::: question 3 Température moyenne
Entre $6$ h et $18$ h, la température à Nouakchott est modélisée par $\theta(t) = 20 + 5\sin\left(\dfrac{\pi t}{12}\right)$, où $t$ est le temps en heures écoulé depuis $6$ h. Calculer la température moyenne sur cette période.
:::

::: etape 3.1 Correction
La période correspond à $t \in [0 ; 12]$ :
$$ \mu = \frac{1}{12}\int_0^{12} \left(20 + 5\sin\frac{\pi t}{12}\right)dt $$
@pause
$$ &= \frac{1}{12}\left[20t - \frac{60}{\pi}\cos\frac{\pi t}{12}\right]_0^{12} \\ &= \frac{1}{12}\left(240 + \frac{60}{\pi} + \frac{60}{\pi}\right) \\ &= 20 + \frac{10}{\pi} $$
:::

::: conclusion 3
La température moyenne vaut $20 + \dfrac{10}{\pi} \approx 23{,}2$ °C.
:::

::: question 4 Vitesse moyenne
Un mobile a pour vitesse $v(t) = 3t^2$ (en m/s). Calculer sa vitesse moyenne entre $t = 0$ et $t = 2$ s.
:::

::: etape 4.1 Correction
La distance parcourue est $\displaystyle\int_0^2 3t^2\,dt = \left[t^3\right]_0^2 = 8$ m.
@pause
$$ \bar{v} = \frac{1}{2}\int_0^2 3t^2\,dt = \frac{8}{2} = 4 $$
:::

::: conclusion 4
La vitesse moyenne vaut $4$ m/s.
:::
