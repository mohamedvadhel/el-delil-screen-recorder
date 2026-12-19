---
id: 7d-suites-2
titre: Suites numériques 2 · Monotonie, bornes et suites périodiques
chapitre: Suites numériques
niveau: 7e D (sciences de la nature)
---

::: rappel Sens de variation d'une fonction
Une fonction $f$ est **croissante** sur un intervalle $I$ si, pour tous $a$ et $b$ de $I$ :
$$ a \le b \implies f(a) \le f(b) $$
Elle est **décroissante** si $a \le b \implies f(a) \ge f(b)$.
@pause
Pour une suite, il suffit de comparer **chaque terme au suivant**.
:::

::: definition 1 Suite croissante, décroissante, monotone
Soit $(u_n)$ une suite définie à partir du rang $n_0$.
- $(u_n)$ est **croissante** si, pour tout $n \ge n_0$, $u_{n+1} \ge u_n$ ;
- $(u_n)$ est **décroissante** si, pour tout $n \ge n_0$, $u_{n+1} \le u_n$ ;
- $(u_n)$ est **constante** si, pour tout $n \ge n_0$, $u_{n+1} = u_n$ ;
- $(u_n)$ est **monotone** si elle est croissante ou décroissante.
@pause
Avec des inégalités strictes, on dit **strictement** croissante ou **strictement** décroissante.
:::

::: methode 1 Trois façons d'étudier le sens de variation
1. **Signe de la différence** : on étudie le signe de $u_{n+1} - u_n$. C'est la méthode la plus générale.
@pause
2. **Comparaison du quotient à 1**, seulement si tous les termes sont **strictement positifs** :
$$ \frac{u_{n+1}}{u_n} \ge 1 \implies u_{n+1} \ge u_n $$
Elle est pratique quand $u_n$ contient des puissances ou des produits.
@pause
3. **Fonction associée**, seulement si $u_n = f(n)$ : si $f$ est croissante sur $[n_0 ; +\infty[$, alors $(u_n)$ est croissante. Même chose pour décroissante.
:::

::: exemple 1 Avec la différence
Soit $u_n = \dfrac{n}{n + 1}$ pour $n \ge 0$.
$$
u_{n+1} - u_n &= \frac{n + 1}{n + 2} - \frac{n}{n + 1} \\
&= \frac{(n + 1)^2 - n(n + 2)}{(n + 1)(n + 2)} \\
&= \frac{1}{(n + 1)(n + 2)}
$$
@pause
Le numérateur vaut $1$ et le dénominateur est positif, donc $u_{n+1} - u_n > 0$ : la suite est **strictement croissante**.
:::

::: exemple 2 Avec le quotient
Soit $v_n = \dfrac{3^n}{n!}$ pour $n \ge 1$. Tous les termes sont strictement positifs.
$$ \frac{v_{n+1}}{v_n} = \frac{3^{n+1}}{(n + 1)!} \times \frac{n!}{3^n} = \frac{3}{n + 1} $$
@pause
Pour $n \ge 2$, on a $n + 1 \ge 3$, donc $\dfrac{3}{n + 1} \le 1$ et $v_{n+1} \le v_n$.
@pause
La suite $(v_n)$ est décroissante **à partir du rang 2**.
> prof: Rappeler que n! = 1 × 2 × … × n. Faire calculer v₁ = 3, v₂ = 4,5, v₃ = 4,5 et v₄ = 3,375 pour voir le changement de sens.
:::

::: exemple 3 Avec la fonction associée
Soit $w_n = 5 - \dfrac{2}{n + 1}$ pour $n \ge 0$, donc $w_n = f(n)$ avec $f(x) = 5 - \dfrac{2}{x + 1}$.
@pause
$f'(x) = \dfrac{2}{(x + 1)^2} > 0$, donc $f$ est croissante sur $[0 ; +\infty[$, et la suite $(w_n)$ est croissante.
:::

::: note Une erreur classique
Pour une suite récurrente $u_{n+1} = f(u_n)$, savoir que $f$ est croissante **ne suffit pas** pour conclure que $(u_n)$ est croissante. Il faut comparer $u_1$ à $u_0$, puis raisonner par récurrence (cours 6).
@pause
Exemple : avec $f(x) = \dfrac{1}{2}x$ croissante et $u_0 = 4$, on obtient $4$, $2$, $1$… La suite est décroissante.
:::

::: definition 2 Suite majorée, minorée, bornée
- $(u_n)$ est **majorée** s'il existe un réel $M$ tel que $u_n \le M$ pour tout $n$. On dit que $M$ est **un majorant**.
- $(u_n)$ est **minorée** s'il existe un réel $m$ tel que $u_n \ge m$ pour tout $n$. On dit que $m$ est **un minorant**.
- $(u_n)$ est **bornée** si elle est à la fois majorée et minorée.
@pause
Un majorant n'est pas unique : si $M$ est un majorant, $M + 1$ en est un aussi.
:::

::: propriete 1 Ce que donne la monotonie
- Une suite **croissante** est **minorée par son premier terme** : $u_n \ge u_{n_0}$.
- Une suite **décroissante** est **majorée par son premier terme** : $u_n \le u_{n_0}$.
:::

::: exemple 4 Montrer qu'une suite est bornée
Soit $u_n = \dfrac{n}{n + 1}$ pour $n \ge 0$.
@pause
Pour tout $n$, $0 \le n < n + 1$, donc en divisant par $n + 1 > 0$ :
$$ 0 \le \frac{n}{n + 1} < 1 $$
@pause
La suite est minorée par $0$ et majorée par $1$ : elle est **bornée**.
:::

::: etape A1 Croissante et majorée
On place les termes $u_n = 3 - \dfrac{a}{n + 1}$. Le point mobile parcourt les rangs $0$ à $8$.
@pause
Faites varier $a$ : quand la suite est-elle croissante ? décroissante ? constante ? Quel majorant ou minorant voit-on ?
> prof: Avec a = 2, la suite monte vers 3 sans jamais l'atteindre : croissante et majorée par 3. Avec a = −2, elle descend vers 3 : décroissante et minorée par 3. Avec a = 0, elle est constante. La pause tombe au rang 4, où u₄ = 2,6 pour a = 2.
@animation
modele: libre
titre: Croissante et majorée
variable: n ; 0 ; 8 ; Rang ; discret
param: a ; -2 ; 2 ; 0.5 ; 2
ligne: -0.5 ; 0 ; 8.5 ; 0
ligne: 0 ; -0.5 ; 0 ; 5.5
ligne: -0.5 ; 3 ; 8.5 ; 3
legende: n ; 8.3 ; -0.35
ligne: -0.12 ; (3-a/1)-0.12 ; 0.12 ; (3-a/1)+0.12 ; 0 ; (3-a/1) ; -0.12 ; (3-a/1)+0.12 ; 0.12 ; (3-a/1)-0.12
ligne: 0.88 ; (3-a/2)-0.12 ; 1.12 ; (3-a/2)+0.12 ; 1 ; (3-a/2) ; 0.88 ; (3-a/2)+0.12 ; 1.12 ; (3-a/2)-0.12
ligne: 1.88 ; (3-a/3)-0.12 ; 2.12 ; (3-a/3)+0.12 ; 2 ; (3-a/3) ; 1.88 ; (3-a/3)+0.12 ; 2.12 ; (3-a/3)-0.12
ligne: 2.88 ; (3-a/4)-0.12 ; 3.12 ; (3-a/4)+0.12 ; 3 ; (3-a/4) ; 2.88 ; (3-a/4)+0.12 ; 3.12 ; (3-a/4)-0.12
ligne: 3.88 ; (3-a/5)-0.12 ; 4.12 ; (3-a/5)+0.12 ; 4 ; (3-a/5) ; 3.88 ; (3-a/5)+0.12 ; 4.12 ; (3-a/5)-0.12
ligne: 4.88 ; (3-a/6)-0.12 ; 5.12 ; (3-a/6)+0.12 ; 5 ; (3-a/6) ; 4.88 ; (3-a/6)+0.12 ; 5.12 ; (3-a/6)-0.12
ligne: 5.88 ; (3-a/7)-0.12 ; 6.12 ; (3-a/7)+0.12 ; 6 ; (3-a/7) ; 5.88 ; (3-a/7)+0.12 ; 6.12 ; (3-a/7)-0.12
ligne: 6.88 ; (3-a/8)-0.12 ; 7.12 ; (3-a/8)+0.12 ; 7 ; (3-a/8) ; 6.88 ; (3-a/8)+0.12 ; 7.12 ; (3-a/8)-0.12
point: M ; t ; 3-a/(t+1)
ligne: t ; 0 ; t ; 3-a/(t+1)
mesure: u ; 3-a/(t+1)
notation: u_n
courbe: non
repere: 4
@fin
:::

::: definition 3 Suite périodique
Une suite $(u_n)$ est **périodique** s'il existe un entier $p \ge 1$ tel que, pour tout $n$ :
$$ u_{n+p} = u_n $$
Le plus petit entier $p$ qui convient est la **période**. Les termes se répètent par blocs de $p$.
:::

::: exemple 5 Une suite de période 4
Soit $u_n = \cos\left(\dfrac{n\pi}{2}\right)$.
$$ u_0 = 1,\; u_1 = 0,\; u_2 = -1,\; u_3 = 0,\; u_4 = 1,\; \dots $$
@pause
Comme $\cos$ est $2\pi$-périodique :
$$ u_{n+4} = \cos\left(\frac{n\pi}{2} + 2\pi\right) = u_n $$
La suite est périodique de période $4$, et bornée entre $-1$ et $1$.
@courbe
x: -0.5 ; 9.5
y: -1.5 ; 1.5
axes: n ; u_n
grille: oui
mesures: 0 1 ; 1 0 ; 2 -1 ; 3 0 ; 4 1 ; 5 0 ; 6 -1 ; 7 0 ; 8 1 ; 9 0 | 3
@fin
> prof: Les points apparaissent un par un : faire remarquer le motif 1, 0, −1, 0 qui se répète.
:::

::: conclusion À retenir
- Pour le sens de variation : signe de $u_{n+1} - u_n$ ; ou quotient $\dfrac{u_{n+1}}{u_n}$ comparé à $1$ si les termes sont strictement positifs ; ou variations de $f$ si $u_n = f(n)$.
- Majorée : $u_n \le M$ ; minorée : $u_n \ge m$ ; bornée : les deux.
- Une suite croissante est minorée par son premier terme ; une suite décroissante est majorée par son premier terme.
- Périodique de période $p$ : $u_{n+p} = u_n$ pour tout $n$.
:::

::: question 1 Sens de variation par la différence
Étudier le sens de variation de la suite définie pour $n \ge 0$ par $u_n = n^2 - 4n + 7$.
:::

::: etape 1.1 Correction
$$
u_{n+1} - u_n &= (n + 1)^2 - 4(n + 1) + 7 - (n^2 - 4n + 7) \\
&= 2n + 1 - 4 \\
&= 2n - 3
$$
@pause
$2n - 3 < 0$ pour $n \le 1$ et $2n - 3 > 0$ pour $n \ge 2$.
@pause
Vérification : $u_0 = 7$, $u_1 = 4$, $u_2 = 3$, $u_3 = 4$, $u_4 = 7$.
:::

::: conclusion 1
La suite décroît de $u_0$ à $u_2$, puis elle est strictement croissante à partir du rang $2$.
:::

::: question 2 Sens de variation par le quotient
Soit $v_n = \dfrac{2^n}{n}$ pour $n \ge 1$. Montrer que $(v_n)$ est croissante à partir du rang $1$.
:::

::: etape 2.1 Correction
Tous les termes sont strictement positifs, on peut donc utiliser le quotient :
$$ \frac{v_{n+1}}{v_n} = \frac{2^{n+1}}{n + 1} \times \frac{n}{2^n} = \frac{2n}{n + 1} $$
@pause
$$ \frac{2n}{n + 1} \ge 1 \iff 2n \ge n + 1 \iff n \ge 1 $$
@pause
Donc pour tout $n \ge 1$, $v_{n+1} \ge v_n$. On vérifie : $v_1 = 2$, $v_2 = 2$, $v_3 = \dfrac{8}{3}$.
:::

::: conclusion 2
$(v_n)$ est croissante à partir du rang $1$ (et strictement croissante à partir du rang $2$).
:::

::: question 3 Suite bornée
Soit $w_n = \dfrac{2n + 3}{n + 1}$ pour $n \ge 0$.
1. Montrer que $w_n = 2 + \dfrac{1}{n + 1}$.
2. En déduire que $(w_n)$ est décroissante et que $2 < w_n \le 3$ pour tout $n$.
:::

::: etape 3.1 Correction
1.
$$ 2 + \frac{1}{n + 1} = \frac{2(n + 1) + 1}{n + 1} = \frac{2n + 3}{n + 1} = w_n $$
@pause
2. Quand $n$ augmente, $n + 1$ augmente, donc $\dfrac{1}{n + 1}$ diminue : $(w_n)$ est décroissante.
@pause
Elle est donc majorée par son premier terme $w_0 = 3$. De plus $\dfrac{1}{n + 1} > 0$, donc $w_n > 2$.
:::

::: conclusion 3
$(w_n)$ est décroissante et bornée : $2 < w_n \le 3$ pour tout $n \ge 0$.
:::

::: question 4 Suite périodique
Soit $(u_n)$ définie par $u_0 = 2$ et $u_{n+1} = \dfrac{1}{1 - u_n}$.
1. Calculer $u_1$, $u_2$ et $u_3$.
2. Que peut-on dire de la suite ? Calculer $u_{100}$.
:::

::: etape 4.1 Correction
1.
$$
u_1 &= \frac{1}{1 - 2} = -1 \\
u_2 &= \frac{1}{1 - (-1)} = \frac{1}{2} \\
u_3 &= \frac{1}{1 - \frac{1}{2}} = 2
$$
@pause
2. $u_3 = u_0$. Comme chaque terme ne dépend que du précédent, la suite recommence : $u_4 = u_1$, $u_5 = u_2$… Elle est périodique de période $3$.
@pause
$100 = 3 \times 33 + 1$, donc $u_{100} = u_1$.
:::

::: conclusion 4
La suite est périodique de période $3$ et $u_{100} = u_1 = -1$.
:::
