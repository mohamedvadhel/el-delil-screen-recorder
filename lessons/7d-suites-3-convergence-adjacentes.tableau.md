---
id: 7d-suites-3
titre: Suites numériques 3 · Convergence, divergence et suites adjacentes
chapitre: Suites numériques
niveau: 7e D (sciences de la nature)
---

::: etape A1 Des termes qui se rapprochent d'un nombre
On place les termes de $u_n = 2 + \dfrac{1{,}5\cos(n\pi)}{n + 1}$, c'est-à-dire $2 + \dfrac{1{,}5}{n + 1}$ pour $n$ pair et $2 - \dfrac{1{,}5}{n + 1}$ pour $n$ impair.
@pause
Les deux droites horizontales délimitent une **bande** de demi-largeur $\varepsilon$ autour de $2$. Réduisez $\varepsilon$ : à partir de quel rang tous les termes restent-ils dans la bande ?
> prof: Pour ε = 0,3, les termes entrent dans la bande au rang 5 et n'en sortent plus : la pause tombe sur ce rang. Réduire ε à 0,2 : le rang recule à 7, mais il existe toujours. C'est exactement la définition de la convergence.
@animation
modele: libre
titre: Bande autour de la limite
variable: n ; 0 ; 12 ; Rang ; discret
param: eps ; 0.2 ; 1 ; 0.1 ; 0.3
notation: eps ; \varepsilon
ligne: -0.5 ; 0 ; 12.5 ; 0
ligne: 0 ; -0.3 ; 0 ; 4
ligne: -0.5 ; 2+eps ; 12.5 ; 2+eps
ligne: -0.5 ; 2-eps ; 12.5 ; 2-eps
legende: n ; 12.2 ; -0.3
ligne: -0.12 ; (3.5)-0.12 ; 0.12 ; (3.5)+0.12 ; 0 ; (3.5) ; -0.12 ; (3.5)+0.12 ; 0.12 ; (3.5)-0.12
ligne: 0.88 ; (1.25)-0.12 ; 1.12 ; (1.25)+0.12 ; 1 ; (1.25) ; 0.88 ; (1.25)+0.12 ; 1.12 ; (1.25)-0.12
ligne: 1.88 ; (2.5)-0.12 ; 2.12 ; (2.5)+0.12 ; 2 ; (2.5) ; 1.88 ; (2.5)+0.12 ; 2.12 ; (2.5)-0.12
ligne: 2.88 ; (1.625)-0.12 ; 3.12 ; (1.625)+0.12 ; 3 ; (1.625) ; 2.88 ; (1.625)+0.12 ; 3.12 ; (1.625)-0.12
ligne: 3.88 ; (2.3)-0.12 ; 4.12 ; (2.3)+0.12 ; 4 ; (2.3) ; 3.88 ; (2.3)+0.12 ; 4.12 ; (2.3)-0.12
ligne: 4.88 ; (1.75)-0.12 ; 5.12 ; (1.75)+0.12 ; 5 ; (1.75) ; 4.88 ; (1.75)+0.12 ; 5.12 ; (1.75)-0.12
ligne: 5.88 ; (2.214)-0.12 ; 6.12 ; (2.214)+0.12 ; 6 ; (2.214) ; 5.88 ; (2.214)+0.12 ; 6.12 ; (2.214)-0.12
ligne: 6.88 ; (1.812)-0.12 ; 7.12 ; (1.812)+0.12 ; 7 ; (1.812) ; 6.88 ; (1.812)+0.12 ; 7.12 ; (1.812)-0.12
ligne: 7.88 ; (2.167)-0.12 ; 8.12 ; (2.167)+0.12 ; 8 ; (2.167) ; 7.88 ; (2.167)+0.12 ; 8.12 ; (2.167)-0.12
ligne: 8.88 ; (1.85)-0.12 ; 9.12 ; (1.85)+0.12 ; 9 ; (1.85) ; 8.88 ; (1.85)+0.12 ; 9.12 ; (1.85)-0.12
ligne: 9.88 ; (2.136)-0.12 ; 10.12 ; (2.136)+0.12 ; 10 ; (2.136) ; 9.88 ; (2.136)+0.12 ; 10.12 ; (2.136)-0.12
ligne: 10.88 ; (1.875)-0.12 ; 11.12 ; (1.875)+0.12 ; 11 ; (1.875) ; 10.88 ; (1.875)+0.12 ; 11.12 ; (1.875)-0.12
point: M ; t ; 2+1.5*cos(pi*t)/(t+1)
ligne: t ; 2 ; t ; 2+1.5*cos(pi*t)/(t+1)
mesure: ecart ; 1.5/(t+1)
notation: |u_n-2|
courbe: non
repere: ent(1.5/eps+0.001)
@fin
:::

::: definition 1 Suite convergente
La suite $(u_n)$ **converge** vers le réel $\ell$ si tout intervalle ouvert contenant $\ell$ contient **tous les termes** $u_n$ **à partir d'un certain rang**.
@pause
On écrit :
$$ \lim_{n \to +\infty} u_n = \ell $$
Si elle existe, la limite est **unique**.
@pause
Une suite qui ne converge pas est dite **divergente**.
:::

::: definition 2 Limite infinie
La suite $(u_n)$ tend vers $+\infty$ si tout intervalle $]A ; +\infty[$ contient tous les termes à partir d'un certain rang. On écrit $\lim u_n = +\infty$.
@pause
De même pour $-\infty$ avec les intervalles $]-\infty ; A[$.
@pause
Une suite qui tend vers $+\infty$ ou $-\infty$ est **divergente**. Une suite peut aussi diverger sans limite, comme $u_n = (-1)^n$ qui alterne entre $1$ et $-1$.
:::

::: propriete 1 Limites de référence et opérations
Pour une suite explicite $u_n = f(n)$ : si $\lim\limits_{x \to +\infty} f(x) = \ell$, alors $\lim\limits_{n \to +\infty} u_n = \ell$.
@pause
$$ \lim_{n \to +\infty} n = +\infty \\ \lim_{n \to +\infty} n^2 = +\infty \\ \lim_{n \to +\infty} \sqrt{n} = +\infty \\ \lim_{n \to +\infty} \frac{1}{n} = 0 $$
@pause
Les règles sur les limites de somme, produit et quotient sont les mêmes que pour les fonctions, avec les mêmes formes indéterminées.
:::

::: exemple 1 Lever une forme indéterminée
Soit $u_n = \dfrac{3n^2 + 1}{n^2 + 5n}$ pour $n \ge 1$. On factorise par le terme de plus haut degré :
$$ u_n = \frac{n^2\left(3 + \frac{1}{n^2}\right)}{n^2\left(1 + \frac{5}{n}\right)} = \frac{3 + \frac{1}{n^2}}{1 + \frac{5}{n}} $$
@pause
Comme $\dfrac{1}{n^2} \to 0$ et $\dfrac{5}{n} \to 0$, on obtient $\lim u_n = 3$.
:::

::: theoreme 1 Théorèmes de comparaison
Soient $(u_n)$, $(v_n)$ et $(w_n)$ trois suites, et des inégalités vraies **à partir d'un certain rang**.
- Si $u_n \ge v_n$ et $\lim v_n = +\infty$, alors $\lim u_n = +\infty$.
- Si $u_n \le v_n$ et $\lim v_n = -\infty$, alors $\lim u_n = -\infty$.
@pause
**Théorème des gendarmes** : si $v_n \le u_n \le w_n$ et si $(v_n)$ et $(w_n)$ convergent vers la **même** limite $\ell$, alors $(u_n)$ converge vers $\ell$.
:::

::: exemple 2 Avec les gendarmes
Soit $u_n = \dfrac{\sin n}{n}$ pour $n \ge 1$. On ne connaît pas la limite de $\sin n$, mais on sait l'encadrer :
$$ -1 \le \sin n \le 1 \implies -\frac{1}{n} \le u_n \le \frac{1}{n} $$
@pause
Les deux suites qui encadrent tendent vers $0$, donc $\lim u_n = 0$.
:::

::: theoreme 2 Suites monotones
- Une suite **croissante et majorée** converge.
- Une suite **décroissante et minorée** converge.
@pause
- Une suite croissante non majorée tend vers $+\infty$ ; une suite décroissante non minorée tend vers $-\infty$.
@pause
Ce théorème dit que la limite **existe**, mais il ne la donne pas.
:::

::: propriete 2 Limite d'une suite récurrente
Si $u_{n+1} = f(u_n)$, si $(u_n)$ converge vers $\ell$ et si $f$ est **continue** en $\ell$, alors :
$$ f(\ell) = \ell $$
@pause
La limite est donc à chercher parmi les solutions de l'équation $f(x) = x$, c'est-à-dire les abscisses des points d'intersection de la courbe de $f$ avec la droite $y = x$.
:::

::: exemple 3 Trouver la limite d'une suite récurrente
Soit $u_0 = 0$ et $u_{n+1} = \dfrac{1}{2}u_n + 2$. On admet (cours 6) que $(u_n)$ est croissante et majorée par $4$.
@pause
D'après le théorème 2, elle converge vers un réel $\ell$. La fonction $f(x) = \dfrac{1}{2}x + 2$ est continue, donc :
$$ \ell = \frac{1}{2}\ell + 2 \iff \frac{1}{2}\ell = 2 \iff \ell = 4 $$
:::

::: definition 3 Suites adjacentes
Deux suites $(u_n)$ et $(v_n)$ sont **adjacentes** si :
- l'une est croissante ;
- l'autre est décroissante ;
- leur différence tend vers $0$ : $\lim (v_n - u_n) = 0$.
:::

::: theoreme 3 Convergence des suites adjacentes
Deux suites adjacentes **convergent vers la même limite** $\ell$.
@pause
Si $(u_n)$ est la croissante et $(v_n)$ la décroissante, alors pour tout $n$ :
$$ u_n \le \ell \le v_n $$
Chaque couple $(u_n ; v_n)$ donne un **encadrement** de $\ell$ de plus en plus précis.
:::

::: etape A2 Deux suites qui se resserrent
On place $u_n = 2 - \dfrac{k}{n + 1}$, qui monte, et $v_n = 2 + \dfrac{k}{(n + 1)^2}$, qui descend. Le segment mobile relie $u_n$ et $v_n$ au rang courant.
@pause
L'écart $v_n - u_n$ diminue vers $0$ : les deux suites sont adjacentes et se rejoignent en $2$.
> prof: Pour k = 1, la pause tombe au rang 4 : l'écart vaut 1/5 + 1/25 = 0,24. Changer k : la limite commune reste 2.
@animation
modele: libre
titre: Suites adjacentes
variable: n ; 0 ; 10 ; Rang ; discret
param: k ; 0.5 ; 2 ; 0.5 ; 1
ligne: -0.5 ; 0 ; 10.5 ; 0
ligne: 0 ; -0.3 ; 0 ; 4.5
ligne: -0.5 ; 2 ; 10.5 ; 2
legende: n ; 10.2 ; -0.3
ligne: -0.12 ; (2-k/1)-0.12 ; 0.12 ; (2-k/1)+0.12 ; 0 ; (2-k/1) ; -0.12 ; (2-k/1)+0.12 ; 0.12 ; (2-k/1)-0.12
ligne: 0.88 ; (2-k/2)-0.12 ; 1.12 ; (2-k/2)+0.12 ; 1 ; (2-k/2) ; 0.88 ; (2-k/2)+0.12 ; 1.12 ; (2-k/2)-0.12
ligne: 1.88 ; (2-k/3)-0.12 ; 2.12 ; (2-k/3)+0.12 ; 2 ; (2-k/3) ; 1.88 ; (2-k/3)+0.12 ; 2.12 ; (2-k/3)-0.12
ligne: 2.88 ; (2-k/4)-0.12 ; 3.12 ; (2-k/4)+0.12 ; 3 ; (2-k/4) ; 2.88 ; (2-k/4)+0.12 ; 3.12 ; (2-k/4)-0.12
ligne: 3.88 ; (2-k/5)-0.12 ; 4.12 ; (2-k/5)+0.12 ; 4 ; (2-k/5) ; 3.88 ; (2-k/5)+0.12 ; 4.12 ; (2-k/5)-0.12
ligne: 4.88 ; (2-k/6)-0.12 ; 5.12 ; (2-k/6)+0.12 ; 5 ; (2-k/6) ; 4.88 ; (2-k/6)+0.12 ; 5.12 ; (2-k/6)-0.12
ligne: 5.88 ; (2-k/7)-0.12 ; 6.12 ; (2-k/7)+0.12 ; 6 ; (2-k/7) ; 5.88 ; (2-k/7)+0.12 ; 6.12 ; (2-k/7)-0.12
ligne: 6.88 ; (2-k/8)-0.12 ; 7.12 ; (2-k/8)+0.12 ; 7 ; (2-k/8) ; 6.88 ; (2-k/8)+0.12 ; 7.12 ; (2-k/8)-0.12
ligne: 7.88 ; (2-k/9)-0.12 ; 8.12 ; (2-k/9)+0.12 ; 8 ; (2-k/9) ; 7.88 ; (2-k/9)+0.12 ; 8.12 ; (2-k/9)-0.12
ligne: 8.88 ; (2-k/10)-0.12 ; 9.12 ; (2-k/10)+0.12 ; 9 ; (2-k/10) ; 8.88 ; (2-k/10)+0.12 ; 9.12 ; (2-k/10)-0.12
ligne: -0.1 ; (2+k/1)-0.1 ; 0.1 ; (2+k/1)-0.1 ; 0.1 ; (2+k/1)+0.1 ; -0.1 ; (2+k/1)+0.1 ; -0.1 ; (2+k/1)-0.1
ligne: 0.9 ; (2+k/4)-0.1 ; 1.1 ; (2+k/4)-0.1 ; 1.1 ; (2+k/4)+0.1 ; 0.9 ; (2+k/4)+0.1 ; 0.9 ; (2+k/4)-0.1
ligne: 1.9 ; (2+k/9)-0.1 ; 2.1 ; (2+k/9)-0.1 ; 2.1 ; (2+k/9)+0.1 ; 1.9 ; (2+k/9)+0.1 ; 1.9 ; (2+k/9)-0.1
ligne: 2.9 ; (2+k/16)-0.1 ; 3.1 ; (2+k/16)-0.1 ; 3.1 ; (2+k/16)+0.1 ; 2.9 ; (2+k/16)+0.1 ; 2.9 ; (2+k/16)-0.1
ligne: 3.9 ; (2+k/25)-0.1 ; 4.1 ; (2+k/25)-0.1 ; 4.1 ; (2+k/25)+0.1 ; 3.9 ; (2+k/25)+0.1 ; 3.9 ; (2+k/25)-0.1
ligne: 4.9 ; (2+k/36)-0.1 ; 5.1 ; (2+k/36)-0.1 ; 5.1 ; (2+k/36)+0.1 ; 4.9 ; (2+k/36)+0.1 ; 4.9 ; (2+k/36)-0.1
ligne: 5.9 ; (2+k/49)-0.1 ; 6.1 ; (2+k/49)-0.1 ; 6.1 ; (2+k/49)+0.1 ; 5.9 ; (2+k/49)+0.1 ; 5.9 ; (2+k/49)-0.1
ligne: 6.9 ; (2+k/64)-0.1 ; 7.1 ; (2+k/64)-0.1 ; 7.1 ; (2+k/64)+0.1 ; 6.9 ; (2+k/64)+0.1 ; 6.9 ; (2+k/64)-0.1
ligne: 7.9 ; (2+k/81)-0.1 ; 8.1 ; (2+k/81)-0.1 ; 8.1 ; (2+k/81)+0.1 ; 7.9 ; (2+k/81)+0.1 ; 7.9 ; (2+k/81)-0.1
ligne: 8.9 ; (2+k/100)-0.1 ; 9.1 ; (2+k/100)-0.1 ; 9.1 ; (2+k/100)+0.1 ; 8.9 ; (2+k/100)+0.1 ; 8.9 ; (2+k/100)-0.1
point: U ; t ; 2-k/(t+1)
point: V ; t ; 2+k/((t+1)^2)
segment: U ; V
mesure: ecart ; k/(t+1)+k/((t+1)^2)
notation: v_n-u_n
courbe: non
repere: 4
@fin
:::

::: conclusion À retenir
- $(u_n)$ converge vers $\ell$ si tout intervalle ouvert contenant $\ell$ contient tous les termes à partir d'un certain rang.
- Gendarmes : $v_n \le u_n \le w_n$ avec $\lim v_n = \lim w_n = \ell$ donne $\lim u_n = \ell$.
- Croissante et majorée, ou décroissante et minorée : la suite converge.
- Si $u_{n+1} = f(u_n)$ converge vers $\ell$ avec $f$ continue, alors $f(\ell) = \ell$.
- Deux suites adjacentes convergent vers la même limite, qu'elles encadrent.
:::

::: question 1 Calculer des limites
Calculer la limite de chacune des suites suivantes.
1. $u_n = \dfrac{2n - 1}{5n + 3}$
2. $v_n = n^2 - 3n$
3. $w_n = \sqrt{n + 1} - \sqrt{n}$
:::

::: etape 1.1 Correction
1. On factorise par $n$ :
$$ u_n = \frac{2 - \frac{1}{n}}{5 + \frac{3}{n}} \to \frac{2}{5} $$
@pause
2. Forme $+\infty - \infty$ : on factorise par $n^2$.
$$ v_n = n^2\left(1 - \frac{3}{n}\right) \to +\infty $$
@pause
3. Forme $+\infty - \infty$ : on multiplie par la quantité conjuguée.
$$ w_n = \frac{(n + 1) - n}{\sqrt{n + 1} + \sqrt{n}} = \frac{1}{\sqrt{n + 1} + \sqrt{n}} \to 0 $$
:::

::: conclusion 1
$\lim u_n = \dfrac{2}{5}$, $\lim v_n = +\infty$ et $\lim w_n = 0$.
:::

::: question 2 Comparaison et gendarmes
1. Soit $a_n = n + (-1)^n$. Montrer que $a_n \ge n - 1$ et en déduire la limite de $(a_n)$.
2. Soit $b_n = \dfrac{n + \cos n}{n}$ pour $n \ge 1$. Encadrer $b_n$ et en déduire sa limite.
:::

::: etape 2.1 Correction
1. $(-1)^n \ge -1$, donc $a_n \ge n - 1$. Comme $\lim (n - 1) = +\infty$, le théorème de comparaison donne $\lim a_n = +\infty$.
@pause
2. $-1 \le \cos n \le 1$, donc $n - 1 \le n + \cos n \le n + 1$. On divise par $n > 0$ :
$$ 1 - \frac{1}{n} \le b_n \le 1 + \frac{1}{n} $$
@pause
Les deux bornes tendent vers $1$ : d'après les gendarmes, $\lim b_n = 1$.
:::

::: conclusion 2
$\lim a_n = +\infty$ et $\lim b_n = 1$.
:::

::: question 3 Limite d'une suite récurrente
Soit $u_0 = 1$ et $u_{n+1} = \sqrt{u_n + 6}$. On admet que $(u_n)$ est croissante et majorée par $3$.
1. Justifier que $(u_n)$ converge.
2. Déterminer sa limite.
:::

::: etape 3.1 Correction
1. $(u_n)$ est croissante et majorée, donc elle converge vers un réel $\ell$. De plus $u_0 = 1 \le u_n \le 3$, donc $1 \le \ell \le 3$.
@pause
2. $f(x) = \sqrt{x + 6}$ est continue sur $[-6 ; +\infty[$, donc $\ell = \sqrt{\ell + 6}$.
@pause
En élevant au carré : $\ell^2 = \ell + 6$, soit $\ell^2 - \ell - 6 = 0$, qui a pour solutions $3$ et $-2$.
@pause
Comme $\ell \ge 1$, on garde $\ell = 3$.
:::

::: conclusion 3
$(u_n)$ converge vers $3$.
:::

::: question 4 Deux suites adjacentes
Soient $u_n = 1 - \dfrac{1}{n}$ et $v_n = 1 + \dfrac{1}{n^2}$ pour $n \ge 1$. Montrer qu'elles sont adjacentes et donner leur limite.
:::

::: etape 4.1 Correction
$u_{n+1} - u_n = \dfrac{1}{n} - \dfrac{1}{n + 1} = \dfrac{1}{n(n + 1)} > 0$ : $(u_n)$ est croissante.
@pause
$v_{n+1} - v_n = \dfrac{1}{(n + 1)^2} - \dfrac{1}{n^2} < 0$ car $(n + 1)^2 > n^2$ : $(v_n)$ est décroissante.
@pause
$v_n - u_n = \dfrac{1}{n^2} + \dfrac{1}{n} \to 0$.
:::

::: conclusion 4
$(u_n)$ et $(v_n)$ sont adjacentes ; elles convergent toutes les deux vers $1$.
:::
