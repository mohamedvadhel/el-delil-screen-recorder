---
id: 7d-equadiff-2
titre: Équations différentielles 2 · Équations avec second membre
chapitre: Équations différentielles
niveau: 7e D (sciences de la nature)
---

::: rappel Équations homogènes
- $y' = ay$ a pour solutions $y = Ce^{ax}$.
- $ay'' + by' + cy = 0$ se résout avec l'équation caractéristique $ar^2 + br + c = 0$.
@pause
Dans ce cours, l'équation a un **second membre** : un terme qui ne dépend pas de $y$, comme dans $y' = 2y - 4$ ou $y'' + y = x$.
:::

::: theoreme 1 Équation y′ = ay + b
Soient $a \ne 0$ et $b$ réels. L'équation $y' = ay + b$ a une **solution constante** $y_p = -\dfrac{b}{a}$, et ses solutions sur $\R$ sont :
$$ y(x) = Ce^{ax} - \frac{b}{a} \qquad C \in \R $$
@pause
Une condition initiale $y(x_0) = y_0$ fixe $C$.
:::

::: demonstration 1 Se ramener à l'équation homogène
$y_p$ est constante, donc $y_p' = 0 = a\,y_p + b$ : c'est bien une solution.
@pause
Pour toute fonction $y$, on pose $z = y - y_p$. Alors :
$$ y' = ay + b \iff z' = a(z + y_p) + b = az + (a\,y_p + b) = az $$
@pause
Donc $z = Ce^{ax}$ et $y = Ce^{ax} + y_p$.
:::

::: theoreme 2 Principe général
Pour une équation linéaire avec second membre (du premier ou du second ordre), la solution générale est :
$$ \text{solution générale} &= \text{une solution particulière} \\ &\quad + \text{solution générale de l'équation homogène} $$
@pause
Au programme, la solution particulière est **donnée** ou se cherche sous une forme simple : constante, polynôme du même degré que le second membre, ou combinaison de $\cos$ et $\sin$.
:::

::: etape A1 Le refroidissement de Newton
Un thé à $90$ °C refroidit dans une pièce à $20$ °C. Sa vitesse de refroidissement est proportionnelle à l'écart avec la pièce :
$$ \theta'(t) = -k\left(\theta(t) - 20\right) \quad \text{soit} \quad \theta' = -k\theta + 20k $$
@pause
La solution constante est $20$, et avec $\theta(0) = 90$ : $\theta(t) = 20 + 70e^{-kt}$. La température tend vers celle de la pièce.
> prof: Le graphique est tracé en dizaines de degrés, la mesure donne la température en °C. Avec k = 0,5 par minute, la pause tombe à t = 2 min, où θ = 20 + 70e⁻¹ ≈ 45,8 °C. Augmenter k : le thé refroidit plus vite, mais vers la même limite. Comparer avec la suite du chapitre 2 qui modélisait le même thé minute par minute.
@animation
modele: libre
titre: Refroidissement de Newton
variable: t ; 0 ; 8 ; Temps en minutes ; min
param: k ; 0.2 ; 1 ; 0.1 ; 0.5
ligne: -0.3 ; 0 ; 8.5 ; 0
ligne: 0 ; -0.3 ; 0 ; 9.5
ligne: 0 ; 2 ; 8.5 ; 2
legende: t ; 8.3 ; -0.4
point: M ; t ; (20+70*exp(-k*t))/10
trace: M
mesure: theta ; 20+70*exp(-k*t) ; °C
notation: \theta(t)
repere: 2
@fin
:::

::: exemple 1 La charge d'un condensateur
Dans un circuit $RC$ alimenté par une tension $E$, la tension $u_C$ aux bornes du condensateur vérifie :
$$ RC\,u_C' + u_C = E $$
@pause
On reconnaît $u_C' = -\dfrac{1}{RC}u_C + \dfrac{E}{RC}$, de solution constante $E$. Avec $u_C(0) = 0$ :
$$ u_C(t) = E\left(1 - e^{-t/\tau}\right) \qquad \tau = RC $$
@pause
@animation
modele: rc | E=6 ; R=1 ; C=100
@fin
> prof: τ = RC = 1 kΩ × 100 µF = 0,1 s. À t = τ, la tension atteint 63 % de E.
:::

::: methode 1 Second ordre avec second membre
1. Résoudre l'équation homogène (équation caractéristique).
2. Trouver une solution particulière $y_p$ : on remplace la forme proposée dans l'équation et on identifie les coefficients.
3. Écrire $y = y_p + y_h$, puis utiliser les conditions initiales **sur cette somme**.
:::

::: exemple 2 Un second membre polynomial
Résolvons $y'' - y' - 2y = -2x + 1$ en cherchant $y_p = \alpha x + \beta$.
@pause
$y_p' = \alpha$ et $y_p'' = 0$ : $-\alpha - 2(\alpha x + \beta) = -2x + 1$, donc $-2\alpha = -2$ et $-\alpha - 2\beta = 1$, soit $\alpha = 1$ et $\beta = -1$.
@pause
L'équation caractéristique $r^2 - r - 2 = 0$ a pour racines $2$ et $-1$ :
$$ y(x) = C_1e^{2x} + C_2e^{-x} + x - 1 $$
:::

::: conclusion À retenir
- $y' = ay + b$ : $y = Ce^{ax} - \dfrac{b}{a}$, la constante $-\dfrac{b}{a}$ étant la solution d'équilibre.
- Solution générale = solution particulière + solution générale de l'équation homogène.
- On cherche la solution particulière sous la forme du second membre, puis on identifie.
- Les conditions initiales s'appliquent à la solution complète.
:::

::: question 1 Premier ordre avec second membre
Résoudre $y' = 2y - 4$, puis trouver la solution telle que $y(0) = 5$.
:::

::: etape 1.1 Correction
Solution constante : $2y - 4 = 0 \iff y = 2$. Donc $y(x) = Ce^{2x} + 2$.
@pause
$y(0) = C + 2 = 5$, d'où $C = 3$.
:::

::: conclusion 1
$y(x) = 3e^{2x} + 2$.
:::

::: question 2 Combien de temps pour refroidir ?
La température d'un objet vérifie $\theta' = -0{,}1(\theta - 25)$ (en minutes), avec $\theta(0) = 85$ °C.
1. Exprimer $\theta(t)$.
2. Au bout de combien de temps l'objet est-il à $40$ °C ?
:::

::: etape 2.1 Correction
1. Solution constante $25$, donc $\theta(t) = 25 + Ce^{-0{,}1t}$ avec $25 + C = 85$, soit $C = 60$.
@pause
2. $25 + 60e^{-0{,}1t} = 40 \iff e^{-0{,}1t} = \dfrac{1}{4} \iff -0{,}1t = -\ln 4 \iff t = 10\ln 4$.
:::

::: conclusion 2
$\theta(t) = 25 + 60e^{-0{,}1t}$, et l'objet atteint $40$ °C au bout de $10\ln 4 \approx 13{,}9$ minutes.
:::

::: question 3 Oscillateur avec second membre
1. Vérifier que $y_p(x) = x$ est solution de $y'' + y = x$.
2. Résoudre l'équation avec $y(0) = 1$ et $y'(0) = 0$.
:::

::: etape 3.1 Correction
1. $y_p'' = 0$, donc $y_p'' + y_p = x$.
@pause
2. L'équation homogène $y'' + y = 0$ donne $A\cos x + B\sin x$, donc $y = A\cos x + B\sin x + x$.
@pause
$y(0) = A = 1$ et $y'(0) = B + 1 = 0$, soit $B = -1$.
:::

::: conclusion 3
$y(x) = \cos x - \sin x + x$.
:::

::: question 4 Second membre constant au second ordre
Résoudre $y'' + 3y' + 2y = 4$ avec $y(0) = 0$ et $y'(0) = 0$.
:::

::: etape 4.1 Correction
Solution particulière constante : $2y_p = 4$, soit $y_p = 2$.
@pause
$r^2 + 3r + 2 = 0$ a pour racines $-1$ et $-2$ : $y = C_1e^{-x} + C_2e^{-2x} + 2$.
@pause
$y(0) = C_1 + C_2 + 2 = 0$ et $y'(0) = -C_1 - 2C_2 = 0$. Donc $C_1 = -2C_2$, puis $-C_2 = -2$ : $C_2 = 2$ et $C_1 = -4$.
:::

::: conclusion 4
$y(x) = 2 - 4e^{-x} + 2e^{-2x}$.
:::
