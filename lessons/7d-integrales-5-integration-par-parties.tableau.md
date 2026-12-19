---
id: 7d-integrales-5
titre: Primitives et calcul intégral 5 · Intégration par parties
chapitre: Primitives et calcul intégral
niveau: 7e D (sciences de la nature)
---

::: rappel Dérivée d'un produit
Si $u$ et $v$ sont dérivables : $(uv)' = u'v + uv'$.
@pause
On ne sait pas trouver directement une primitive de $x \mapsto x\cos x$ : ce n'est ni une somme ni une forme $u'u^n$. L'intégration par parties ramène ce calcul à un calcul plus simple.
:::

::: theoreme 1 Formule d'intégration par parties
Soient $u$ et $v$ dérivables sur $[a ; b]$, avec $u'$ et $v'$ continues. Alors :
$$ \int_a^b u(x)\,v'(x)\,dx = \Big[u(x)\,v(x)\Big]_a^b - \int_a^b u'(x)\,v(x)\,dx $$
:::

::: demonstration 1 D'où vient la formule
$uv$ est une primitive de $(uv)' = u'v + uv'$, donc :
$$ \int_a^b \left(u'v + uv'\right)dx = \Big[uv\Big]_a^b $$
@pause
Par linéarité, $\displaystyle\int_a^b uv'\,dx + \int_a^b u'v\,dx = \Big[uv\Big]_a^b$, ce qui donne la formule.
:::

::: etape A1 Un rectangle partagé en deux
On prend $u(s) = s$ et $v(s) = s^2$. La parabole partage le rectangle de côtés $b$ et $b^2$ en deux parties.
@pause
La partie sous la courbe a pour aire $\displaystyle\int_0^b v\,du = \int_0^b s^2\,ds = \frac{b^3}{3}$ ; la partie à gauche de la courbe a pour aire $\displaystyle\int_0^b u\,dv = \int_0^b s \times 2s\,ds = \frac{2b^3}{3}$.
@pause
Leur somme vaut $b^3 = u(b)\,v(b)$ : c'est exactement la formule d'intégration par parties.
> prof: Le dessin est agrandi deux fois. La mesure donne l'aire sous la courbe, en unités du repère. Pour b = 1 (pause), elle vaut 1/3, et l'autre partie 2/3 : le rectangle d'aire 1 est bien partagé.
@animation
modele: libre
titre: Rectangle partagé
variable: b ; 0.5 ; 1.5 ; Borne b
ligne: -0.2 ; 0 ; 3.4 ; 0
ligne: 0 ; -0.2 ; 0 ; 4.8
ligne: 0 ; 0 ; 0.25 ; 0.03124 ; 0.5 ; 0.125 ; 0.75 ; 0.2812 ; 1 ; 0.5 ; 1.25 ; 0.7812 ; 1.5 ; 1.125 ; 1.75 ; 1.5312 ; 2 ; 2 ; 2.25 ; 2.532 ; 2.5 ; 3.124 ; 2.75 ; 3.782 ; 3 ; 4.5
relation: b ; t
point: P ; 2*b ; 2*b^2
ligne: 0 ; 2*(b^2) ; 2*(b) ; 2*(b^2) ; 2*(b) ; 0
mesure: dessous ; b^3/3
notation: \int_0^b x^2\,dx
repere: 1
@fin
:::

::: methode 1 Bien choisir u et v'
- On prend pour $u$ la fonction qui **se simplifie en la dérivant** : un polynôme ($x$, $x^2$…).
- On prend pour $v'$ la fonction dont on connaît **facilement une primitive** : $\cos$, $\sin$, $\sqrt{ax + b}$, $(ax + b)^n$…
- On écrit clairement les quatre fonctions avant de calculer :
$$ u = \dots \quad u' = \dots \qquad v' = \dots \quad v = \dots $$
:::

::: exemple 1 L'intégrale de x cos x
Calculons $I = \displaystyle\int_0^{\pi/2} x\cos x\,dx$.
@pause
$$ u(x) = x \quad u'(x) = 1 \qquad v'(x) = \cos x \quad v(x) = \sin x $$
@pause
$$ I &= \Big[x\sin x\Big]_0^{\pi/2} - \int_0^{\pi/2} \sin x\,dx \\ &= \frac{\pi}{2} - \Big[-\cos x\Big]_0^{\pi/2} \\ &= \frac{\pi}{2} - 1 $$
:::

::: exemple 2 Trouver une primitive par parties
Une primitive de $f(x) = x\sin x$ est la fonction $F(x) = \displaystyle\int_0^x t\sin t\,dt$.
@pause
Avec $u = t$, $v' = \sin t$, $u' = 1$ et $v = -\cos t$ :
$$ F(x) = \Big[-t\cos t\Big]_0^x + \int_0^x \cos t\,dt = -x\cos x + \sin x $$
@pause
Vérification : $F'(x) = -\cos x + x\sin x + \cos x = x\sin x$.
:::

::: note Deux intégrations par parties
Avec $x^2$, une seule intégration par parties ne suffit pas : elle laisse une intégrale avec $x$, qu'on traite par une seconde intégration par parties.
:::

::: conclusion À retenir
- $\displaystyle\int_a^b uv' = \Big[uv\Big]_a^b - \int_a^b u'v$.
- $u$ : ce qui se simplifie en dérivant ; $v'$ : ce qui s'intègre facilement.
- On peut avoir besoin de deux intégrations par parties successives.
- On vérifie une primitive obtenue en la dérivant.
:::

::: question 1 Une intégration par parties
Calculer $I = \displaystyle\int_0^{\pi} x\sin x\,dx$.
:::

::: etape 1.1 Correction
$u = x$, $u' = 1$, $v' = \sin x$, $v = -\cos x$.
@pause
$$ I = \Big[-x\cos x\Big]_0^{\pi} + \int_0^{\pi} \cos x\,dx = (-\pi \times (-1)) - 0 + \Big[\sin x\Big]_0^{\pi} = \pi $$
:::

::: conclusion 1
$I = \pi$.
:::

::: question 2 Avec une racine carrée
Calculer $J = \displaystyle\int_0^1 x\sqrt{1 + x}\,dx$.
:::

::: etape 2.1 Correction
$u = x$, $u' = 1$, $v' = (1 + x)^{1/2}$, $v = \dfrac{2}{3}(1 + x)^{3/2}$.
@pause
$$ J &= \Big[\frac{2}{3}x(1 + x)^{3/2}\Big]_0^1 - \frac{2}{3}\int_0^1 (1 + x)^{3/2}\,dx \\ &= \frac{2}{3} \times 2\sqrt{2} - \frac{2}{3} \times \frac{2}{5}\Big[(1 + x)^{5/2}\Big]_0^1 $$
@pause
$(1 + x)^{5/2}$ vaut $4\sqrt{2}$ en $1$ et $1$ en $0$ :
$$ J = \frac{4\sqrt{2}}{3} - \frac{4}{15}\left(4\sqrt{2} - 1\right) = \frac{20\sqrt{2} - 16\sqrt{2} + 4}{15} = \frac{4\sqrt{2} + 4}{15} $$
:::

::: conclusion 2
$J = \dfrac{4(\sqrt{2} + 1)}{15} \approx 0{,}644$.
:::

::: question 3 Deux intégrations par parties
Calculer $K = \displaystyle\int_0^{\pi/2} x^2\cos x\,dx$.
:::

::: etape 3.1 Correction
Première intégration : $u = x^2$, $u' = 2x$, $v' = \cos x$, $v = \sin x$.
$$ K = \Big[x^2\sin x\Big]_0^{\pi/2} - 2\int_0^{\pi/2} x\sin x\,dx = \frac{\pi^2}{4} - 2\int_0^{\pi/2} x\sin x\,dx $$
@pause
Seconde : d'après l'exemple 2, $\displaystyle\int_0^{\pi/2} x\sin x\,dx = \Big[-x\cos x + \sin x\Big]_0^{\pi/2} = 1$.
:::

::: conclusion 3
$K = \dfrac{\pi^2}{4} - 2 \approx 0{,}467$.
:::

::: question 4 Une primitive
Déterminer une primitive de $f(x) = x\cos(2x)$ sur $\R$.
:::

::: etape 4.1 Correction
$F(x) = \displaystyle\int_0^x t\cos(2t)\,dt$ avec $u = t$, $u' = 1$, $v' = \cos(2t)$, $v = \dfrac{1}{2}\sin(2t)$.
@pause
$$ F(x) &= \Big[\frac{t}{2}\sin(2t)\Big]_0^x - \frac{1}{2}\int_0^x \sin(2t)\,dt \\ &= \frac{x}{2}\sin(2x) + \frac{1}{4}\Big[\cos(2t)\Big]_0^x $$
@pause
$$ F(x) = \frac{x}{2}\sin(2x) + \frac{1}{4}\cos(2x) - \frac{1}{4} $$
:::

::: conclusion 4
Une primitive de $x\cos(2x)$ est $\dfrac{x}{2}\sin(2x) + \dfrac{1}{4}\cos(2x)$.
:::
