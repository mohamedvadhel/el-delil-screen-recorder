---
id: 7d-equadiff-1
titre: Équations différentielles 1 · Équations homogènes du premier et du second ordre
chapitre: Équations différentielles
niveau: 7e D (sciences de la nature)
---

::: etape A1 Une équation dont l'inconnue est une fonction
Une population de bactéries augmente d'autant plus vite qu'elle est nombreuse : sa vitesse de croissance est proportionnelle à son effectif. Si $N(t)$ est l'effectif à l'instant $t$ :
$$ N'(t) = k\,N(t) $$
@pause
L'inconnue n'est pas un nombre mais une **fonction** $N$, et l'équation relie $N$ à sa dérivée : c'est une **équation différentielle**.
@pause
On connaît déjà une solution : $N(t) = e^{kt}$, car sa dérivée vaut $k\,e^{kt}$.
:::

::: definition 1 Équation différentielle
Une **équation différentielle** est une équation dont l'inconnue est une fonction $y$ de la variable $x$ (ou $t$), et qui fait intervenir ses dérivées $y'$, $y''$.
@pause
**Résoudre** l'équation sur $\R$, c'est trouver **toutes** les fonctions dérivables (deux fois si $y''$ apparaît) qui la vérifient.
:::

::: theoreme 1 Équation y′ = ay
Soit $a$ un réel. Les solutions sur $\R$ de l'équation $y' = ay$ sont les fonctions :
$$ y(x) = C\,e^{ax} \qquad C \in \R $$
@pause
Pour $x_0$ et $y_0$ donnés, il existe **une seule** solution telle que $y(x_0) = y_0$ : c'est la **condition initiale**.
@pause
Plus généralement, $\alpha y' + \beta y = 0$ avec $\alpha \ne 0$ s'écrit $y' = -\dfrac{\beta}{\alpha}y$.
:::

::: demonstration 1 Il n'y a pas d'autre solution
Soit $y$ une solution. On pose $z(x) = y(x)\,e^{-ax}$.
$$ z'(x) = y'(x)\,e^{-ax} - a\,y(x)\,e^{-ax} = \left(y'(x) - a\,y(x)\right)e^{-ax} = 0 $$
@pause
$z$ est donc constante, égale à un réel $C$, et $y(x) = C\,e^{ax}$.
:::

::: etape A2 Suivre les flèches
Chaque petit trait a pour pente $a\,y$ : c'est la pente qu'impose l'équation $y' = ay$ en ce point. La courbe tracée est la solution qui vaut $c$ en $0$.
@pause
La solution **suit les directions** du champ : elle est tangente à chaque trait qu'elle traverse. Changer $c$ donne une autre solution ; changer $a$ change tout le champ.
> prof: La mesure donne la pente de la solution au point M, égale à a × y. La pause tombe en x = 0, où la pente vaut a × c = 0,5. Avec a négatif, on obtient une décroissance, comme pour la radioactivité.
@animation
modele: libre
titre: Champ de directions
variable: x ; -2 ; 2 ; Abscisse de M
param: a ; -0.75 ; 0.75 ; 0.25 ; 0.5
param: c ; 0.5 ; 2 ; 0.5 ; 1
ligne: -2.2 ; 0 ; 2.2 ; 0
ligne: 0 ; -0.2 ; 0 ; 4
relation: da ; 0.18/sqrt(1+(a*0.5)^2)
relation: db ; 0.18/sqrt(1+(a*1.5)^2)
relation: dc ; 0.18/sqrt(1+(a*2.5)^2)
relation: dd ; 0.18/sqrt(1+(a*3.5)^2)
ligne: -1.5-da ; 0.5-a*0.5*da ; -1.5+da ; 0.5+a*0.5*da
ligne: -0.5-da ; 0.5-a*0.5*da ; -0.5+da ; 0.5+a*0.5*da
ligne: 0.5-da ; 0.5-a*0.5*da ; 0.5+da ; 0.5+a*0.5*da
ligne: 1.5-da ; 0.5-a*0.5*da ; 1.5+da ; 0.5+a*0.5*da
ligne: -1.5-db ; 1.5-a*1.5*db ; -1.5+db ; 1.5+a*1.5*db
ligne: -0.5-db ; 1.5-a*1.5*db ; -0.5+db ; 1.5+a*1.5*db
ligne: 0.5-db ; 1.5-a*1.5*db ; 0.5+db ; 1.5+a*1.5*db
ligne: 1.5-db ; 1.5-a*1.5*db ; 1.5+db ; 1.5+a*1.5*db
ligne: -1.5-dc ; 2.5-a*2.5*dc ; -1.5+dc ; 2.5+a*2.5*dc
ligne: -0.5-dc ; 2.5-a*2.5*dc ; -0.5+dc ; 2.5+a*2.5*dc
ligne: 0.5-dc ; 2.5-a*2.5*dc ; 0.5+dc ; 2.5+a*2.5*dc
ligne: 1.5-dc ; 2.5-a*2.5*dc ; 1.5+dc ; 2.5+a*2.5*dc
ligne: -1.5-dd ; 3.5-a*3.5*dd ; -1.5+dd ; 3.5+a*3.5*dd
ligne: -0.5-dd ; 3.5-a*3.5*dd ; -0.5+dd ; 3.5+a*3.5*dd
ligne: 0.5-dd ; 3.5-a*3.5*dd ; 0.5+dd ; 3.5+a*3.5*dd
ligne: 1.5-dd ; 3.5-a*3.5*dd ; 1.5+dd ; 3.5+a*3.5*dd
ligne: -2 ; c*exp(-2*a) ; -1.5 ; c*exp(-1.5*a) ; -1 ; c*exp(-1*a) ; -0.5 ; c*exp(-0.5*a) ; 0 ; c*exp(0*a) ; 0.5 ; c*exp(0.5*a) ; 1 ; c*exp(1*a) ; 1.5 ; c*exp(1.5*a) ; 2 ; c*exp(2*a)
relation: x ; t
point: M ; x ; c*exp(a*x)
mesure: pente ; a*c*exp(a*x)
notation: y'(x) = a\,y(x)
repere: 0
@fin
:::

::: theoreme 2 Équation y″ + ω²y = 0
Soit $\omega$ un réel non nul. Les solutions sur $\R$ de $y'' + \omega^2 y = 0$ sont les fonctions :
$$ y(x) = A\cos(\omega x) + B\sin(\omega x) \qquad A, B \in \R $$
@pause
Deux conditions, par exemple $y(0)$ et $y'(0)$, déterminent une seule solution. Ces fonctions décrivent des **oscillations** de période $\dfrac{2\pi}{\omega}$.
:::

::: etape A3 Un oscillateur sans frottement
Un solide accroché à un ressort de raideur $k$ vérifie $x'' + \dfrac{k}{m}x = 0$ : c'est l'équation $y'' + \omega^2 y = 0$ avec $\omega = \sqrt{\dfrac{k}{m}}$.
@pause
La courbe $x(t)$ est une sinusoïde de période $T_0 = 2\pi\sqrt{\dfrac{m}{k}}$.
> prof: Avec k = 20 N/m et m = 0,5 kg, ω = √40 ≈ 6,3 rad/s et T₀ ≈ 1 s. Monter h au-dessus de 0 ajoute un frottement : on obtient le cas Δ < 0 de l'équation générale, avec des oscillations amorties.
@animation
modele: ressort | k=20 ; m=0.5 ; x0=5 ; h=0
@fin
:::

::: theoreme 3 Équation ay″ + by′ + cy = 0
Soient $a \ne 0$, $b$, $c$ réels. On cherche des solutions de la forme $e^{rx}$ : cela donne l'**équation caractéristique**
$$ ar^2 + br + c = 0 \qquad \Delta = b^2 - 4ac $$
@pause
- Si $\Delta > 0$, de racines réelles $r_1$ et $r_2$ : $y = C_1\,e^{r_1 x} + C_2\,e^{r_2 x}$.
- Si $\Delta = 0$, de racine double $r$ : $y = (C_1 x + C_2)\,e^{rx}$.
@pause
- Si $\Delta < 0$, de racines complexes $\alpha \pm i\beta$ : $y = e^{\alpha x}\left(C_1\cos(\beta x) + C_2\sin(\beta x)\right)$.
@pause
$C_1$ et $C_2$ sont des réels, fixés par deux conditions initiales.
:::

::: methode 1 Résoudre une équation homogène du second ordre
1. Écrire l'équation caractéristique et calculer $\Delta$.
2. Trouver ses racines (réelles ou complexes, comme au chapitre des nombres complexes).
3. Écrire la solution générale selon le signe de $\Delta$.
4. Utiliser les conditions initiales pour trouver $C_1$ et $C_2$.
:::

::: conclusion À retenir
- $y' = ay$ : $y = Ce^{ax}$ ; une condition initiale fixe $C$.
- $y'' + \omega^2 y = 0$ : $y = A\cos(\omega x) + B\sin(\omega x)$.
- $ay'' + by' + cy = 0$ : équation caractéristique $ar^2 + br + c = 0$, puis trois cas selon $\Delta$.
- Une équation du second ordre demande deux conditions initiales.
:::

::: question 1 Premier ordre
Résoudre $y' + 2y = 0$, puis trouver la solution telle que $y(0) = 3$.
:::

::: etape 1.1 Correction
$y' = -2y$ : les solutions sont $y(x) = Ce^{-2x}$.
@pause
$y(0) = C = 3$.
:::

::: conclusion 1
La solution cherchée est $y(x) = 3e^{-2x}$.
:::

::: question 2 Deux racines réelles
Résoudre $y'' - 3y' + 2y = 0$ avec $y(0) = 0$ et $y'(0) = 1$.
:::

::: etape 2.1 Correction
Équation caractéristique : $r^2 - 3r + 2 = 0$, de racines $1$ et $2$. Donc $y = C_1e^x + C_2e^{2x}$.
@pause
$y(0) = C_1 + C_2 = 0$ et $y'(0) = C_1 + 2C_2 = 1$, d'où $C_2 = 1$ et $C_1 = -1$.
:::

::: conclusion 2
$y(x) = e^{2x} - e^x$.
:::

::: question 3 Oscillations
Résoudre $y'' + 4y = 0$ avec $y(0) = 1$ et $y'(0) = 2$.
:::

::: etape 3.1 Correction
C'est $y'' + \omega^2 y = 0$ avec $\omega = 2$ : $y = A\cos(2x) + B\sin(2x)$.
@pause
$y(0) = A = 1$. $y'(x) = -2A\sin(2x) + 2B\cos(2x)$, donc $y'(0) = 2B = 2$ et $B = 1$.
:::

::: conclusion 3
$y(x) = \cos(2x) + \sin(2x)$.
:::

::: question 4 Racine double et racines complexes
Donner la solution générale de :
1. $y'' - 4y' + 4y = 0$
2. $y'' + 2y' + 5y = 0$
:::

::: etape 4.1 Correction
1. $r^2 - 4r + 4 = (r - 2)^2$ : racine double $2$. Donc $y = (C_1x + C_2)e^{2x}$.
@pause
2. $r^2 + 2r + 5 = 0$ : $\Delta = 4 - 20 = -16 = (4i)^2$, racines $\dfrac{-2 \pm 4i}{2} = -1 \pm 2i$.
@pause
Donc $\alpha = -1$, $\beta = 2$ et $y = e^{-x}\left(C_1\cos(2x) + C_2\sin(2x)\right)$.
:::

::: conclusion 4
1. $y = (C_1x + C_2)e^{2x}$. 2. $y = e^{-x}\left(C_1\cos(2x) + C_2\sin(2x)\right)$, des oscillations amorties.
:::
