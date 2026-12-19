---
id: 7d-suites-4
titre: Suites numériques 4 · Suites arithmétiques
chapitre: Suites numériques
niveau: 7e D (sciences de la nature)
---

::: etape A1 Un salaire qui augmente du même montant
Un employé gagne $80\,000$ MRU par an la première année. Chaque année, son salaire augmente de $6\,000$ MRU.
@pause
On note $s_n$ son salaire de l'année $n$, avec $s_1 = 80\,000$. Alors :
$$ s_{n+1} = s_n + 6\,000 $$
@pause
On passe d'un terme au suivant en **ajoutant toujours le même nombre** : c'est une suite arithmétique.
> prof: Faire calculer s₂, s₃ et s₄, puis demander s₂₀ sans tout calculer : on ajoute 19 fois 6 000.
:::

::: definition 1 Suite arithmétique
Une suite $(u_n)$ est **arithmétique** s'il existe un réel $r$ tel que, pour tout $n$ :
$$ u_{n+1} = u_n + r $$
Le nombre $r$ est la **raison** de la suite.
@pause
Pour montrer qu'une suite est arithmétique, on calcule $u_{n+1} - u_n$ et on vérifie que le résultat **ne dépend pas de $n$**.
:::

::: propriete 1 Terme général
Si $(u_n)$ est arithmétique de raison $r$, alors pour tous entiers $n$ et $p$ :
$$
u_n &= u_0 + n\,r \\
u_n &= u_p + (n - p)\,r
$$
@pause
Par exemple $u_n = u_1 + (n - 1)\,r$ quand le premier terme est $u_1$.
@pause
Dans l'activité : $s_{20} = s_1 + 19 \times 6\,000 = 194\,000$ MRU.
:::

::: propriete 2 Sens de variation et limite
Soit $(u_n)$ arithmétique de raison $r$. Comme $u_{n+1} - u_n = r$ :
- si $r > 0$, la suite est strictement croissante et $\lim u_n = +\infty$ ;
- si $r < 0$, la suite est strictement décroissante et $\lim u_n = -\infty$ ;
- si $r = 0$, la suite est constante.
:::

::: etape A2 Des points alignés
On place les points $(n ; u_n)$ d'une suite arithmétique de premier terme $u_0$ et de raison $r$.
@pause
Changez $r$ et $u_0$ : les points restent **alignés**. La raison est le coefficient directeur de la droite qui les porte.
> prof: Montrer r positif, nul puis négatif. La pause tombe au rang 5, où u₅ = 1 + 5 × 0,5 = 3,5 avec les réglages de départ.
@animation
modele: libre
titre: Suite arithmétique
variable: n ; 0 ; 8 ; Rang ; discret
param: d ; -3 ; 3 ; 0.5 ; 1
param: r ; -1 ; 1 ; 0.25 ; 0.5
notation: d ; u_0
ligne: -0.5 ; 0 ; 8.5 ; 0
ligne: 0 ; -5 ; 0 ; 5
ligne: -0.5 ; d-0.5*r ; 8.5 ; d+8.5*r
legende: n ; 8.2 ; -0.4
ligne: -0.12 ; (d+0*r)-0.12 ; 0.12 ; (d+0*r)+0.12 ; 0 ; (d+0*r) ; -0.12 ; (d+0*r)+0.12 ; 0.12 ; (d+0*r)-0.12
ligne: 0.88 ; (d+1*r)-0.12 ; 1.12 ; (d+1*r)+0.12 ; 1 ; (d+1*r) ; 0.88 ; (d+1*r)+0.12 ; 1.12 ; (d+1*r)-0.12
ligne: 1.88 ; (d+2*r)-0.12 ; 2.12 ; (d+2*r)+0.12 ; 2 ; (d+2*r) ; 1.88 ; (d+2*r)+0.12 ; 2.12 ; (d+2*r)-0.12
ligne: 2.88 ; (d+3*r)-0.12 ; 3.12 ; (d+3*r)+0.12 ; 3 ; (d+3*r) ; 2.88 ; (d+3*r)+0.12 ; 3.12 ; (d+3*r)-0.12
ligne: 3.88 ; (d+4*r)-0.12 ; 4.12 ; (d+4*r)+0.12 ; 4 ; (d+4*r) ; 3.88 ; (d+4*r)+0.12 ; 4.12 ; (d+4*r)-0.12
ligne: 4.88 ; (d+5*r)-0.12 ; 5.12 ; (d+5*r)+0.12 ; 5 ; (d+5*r) ; 4.88 ; (d+5*r)+0.12 ; 5.12 ; (d+5*r)-0.12
ligne: 5.88 ; (d+6*r)-0.12 ; 6.12 ; (d+6*r)+0.12 ; 6 ; (d+6*r) ; 5.88 ; (d+6*r)+0.12 ; 6.12 ; (d+6*r)-0.12
ligne: 6.88 ; (d+7*r)-0.12 ; 7.12 ; (d+7*r)+0.12 ; 7 ; (d+7*r) ; 6.88 ; (d+7*r)+0.12 ; 7.12 ; (d+7*r)-0.12
point: M ; t ; d+t*r
ligne: t ; 0 ; t ; d+t*r
mesure: u ; d+t*r
notation: u_n
courbe: non
repere: 5
@fin
Le curseur $d$ règle le premier terme $u_0$.
:::

::: propriete 3 Trois termes consécutifs
Si $a$, $b$, $c$ sont trois termes consécutifs d'une suite arithmétique, alors $b$ est la **moyenne** des deux autres :
$$ b = \frac{a + c}{2} \qquad \text{soit} \qquad 2b = a + c $$
:::

::: propriete 4 Somme de termes consécutifs
La somme de termes consécutifs d'une suite arithmétique vaut :
$$ S = \text{(nombre de termes)} \times \frac{\text{premier terme} + \text{dernier terme}}{2} $$
@pause
En particulier, pour tout $n \ge 1$ :
$$ 1 + 2 + 3 + \dots + n = \frac{n(n + 1)}{2} $$
:::

::: demonstration 1 L'astuce de Gauss
On écrit la somme $S = 1 + 2 + \dots + n$ deux fois, la seconde à l'envers :
$$
S &= 1 + 2 + \dots + (n - 1) + n \\
S &= n + (n - 1) + \dots + 2 + 1
$$
@pause
On additionne colonne par colonne : chaque colonne vaut $n + 1$ et il y a $n$ colonnes.
$$ 2S = n(n + 1) \qquad \text{donc} \qquad S = \frac{n(n + 1)}{2} $$
@pause
Le même raisonnement marche pour toute suite arithmétique : la somme du premier et du dernier terme est égale à celle du deuxième et de l'avant-dernier, et ainsi de suite.
> prof: Raconter l'anecdote : le jeune Gauss aurait calculé 1 + 2 + … + 100 = 5 050 en quelques secondes.
:::

::: exemple 1 Compter les termes
Calculer $S = 7 + 10 + 13 + \dots + 100$.
@pause
C'est une suite arithmétique de premier terme $7$ et de raison $3$. Le terme $100$ s'écrit $7 + 3k$ avec $k = \dfrac{100 - 7}{3} = 31$ : il y a donc $31 + 1 = 32$ termes.
@pause
$$ S = 32 \times \frac{7 + 100}{2} = 16 \times 107 = 1\,712 $$
:::

::: note Compter les termes sans se tromper
De $u_p$ à $u_n$, il y a $n - p + 1$ termes, et non $n - p$. De $u_0$ à $u_n$, il y en a $n + 1$.
:::

::: conclusion À retenir
- Arithmétique de raison $r$ : $u_{n+1} = u_n + r$, et $u_{n+1} - u_n$ est constant.
- Terme général : $u_n = u_0 + n\,r = u_p + (n - p)\,r$.
- $r > 0$ : croissante vers $+\infty$ ; $r < 0$ : décroissante vers $-\infty$.
- Somme : nombre de termes $\times$ (premier $+$ dernier) $\div 2$, et $1 + 2 + \dots + n = \dfrac{n(n + 1)}{2}$.
:::

::: question 1 Retrouver le premier terme et la raison
$(u_n)$ est une suite arithmétique telle que $u_3 = 7$ et $u_8 = 22$.
1. Calculer la raison $r$ et le premier terme $u_0$.
2. Exprimer $u_n$ en fonction de $n$, puis calculer $u_{50}$.
:::

::: etape 1.1 Correction
1. $u_8 = u_3 + (8 - 3)\,r$, donc $22 = 7 + 5r$ et $r = 3$.
@pause
Puis $u_3 = u_0 + 3r$, donc $7 = u_0 + 9$ et $u_0 = -2$.
@pause
2. $u_n = -2 + 3n$, donc $u_{50} = -2 + 150 = 148$.
:::

::: conclusion 1
$r = 3$, $u_0 = -2$, $u_n = 3n - 2$ et $u_{50} = 148$.
:::

::: question 2 Une plantation d'arbres
Une association plante $120$ arbres la première année, puis $15$ arbres de plus chaque année que l'année précédente.
1. Combien d'arbres plante-t-elle la dixième année ?
2. Combien d'arbres a-t-elle plantés en tout au bout de dix ans ?
:::

::: etape 2.1 Correction
1. On note $a_n$ le nombre d'arbres plantés l'année $n$. La suite est arithmétique de premier terme $a_1 = 120$ et de raison $15$ :
$$ a_{10} = a_1 + 9 \times 15 = 120 + 135 = 255 $$
@pause
2. On additionne $10$ termes consécutifs :
$$ S = 10 \times \frac{120 + 255}{2} = 5 \times 375 = 1\,875 $$
:::

::: conclusion 2
L'association plante $255$ arbres la dixième année et $1\,875$ arbres en dix ans.
:::

::: question 3 La somme des nombres impairs
Montrer que, pour tout $n \ge 1$ :
$$ 1 + 3 + 5 + \dots + (2n - 1) = n^2 $$
:::

::: etape 3.1 Correction
Les nombres impairs forment une suite arithmétique de raison $2$ : $u_k = 2k - 1$ pour $k$ de $1$ à $n$. Il y a donc $n$ termes.
@pause
$$ S = n \times \frac{1 + (2n - 1)}{2} = n \times \frac{2n}{2} = n^2 $$
:::

::: conclusion 3
La somme des $n$ premiers nombres impairs vaut $n^2$.
:::

::: question 4 Une suite auxiliaire arithmétique
Soit $(v_n)$ définie par $v_0 = 1$ et $v_{n+1} = \dfrac{v_n}{v_n + 1}$. On admet que $v_n > 0$ pour tout $n$, et on pose $w_n = \dfrac{1}{v_n}$.
1. Montrer que $(w_n)$ est arithmétique.
2. En déduire $w_n$ puis $v_n$ en fonction de $n$, et la limite de $(v_n)$.
:::

::: etape 4.1 Correction
1.
$$ w_{n+1} = \frac{1}{v_{n+1}} = \frac{v_n + 1}{v_n} = 1 + \frac{1}{v_n} = 1 + w_n $$
@pause
Donc $w_{n+1} - w_n = 1$ : $(w_n)$ est arithmétique de raison $1$, avec $w_0 = \dfrac{1}{v_0} = 1$.
@pause
2. $w_n = 1 + n$, donc $v_n = \dfrac{1}{n + 1}$, et $\lim v_n = 0$.
> prof: C'est la conjecture faite au cours 1 sur la suite homographique : elle est maintenant démontrée.
:::

::: conclusion 4
$(w_n)$ est arithmétique de raison $1$, $w_n = n + 1$, $v_n = \dfrac{1}{n + 1}$ et $\lim v_n = 0$.
:::
