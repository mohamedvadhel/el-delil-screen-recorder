---
id: 7d-suites-1
titre: Suites numériques 1 · Modes de définition
chapitre: Suites numériques
niveau: 7e D (sciences de la nature)
---

::: etape A1 Une population qui grandit
Une ville compte $10\,000$ habitants en 2025. Chaque année, sa population augmente de $3\,\%$ et $200$ personnes viennent s'y installer.
@pause
On note $u_n$ le nombre d'habitants l'année $2025 + n$. Alors $u_0 = 10\,000$ et, pour passer d'une année à la suivante :
$$ u_{n+1} = 1{,}03\,u_n + 200 $$
@pause
On obtient une **liste de nombres** indexés par les entiers : $u_0$, $u_1$, $u_2$… C'est une **suite**.
> prof: Faire calculer u₁ = 10 500 et u₂ = 11 015 à la calculatrice. Demander si l'on peut obtenir u₁₀ directement : pas encore, il faut tous les termes précédents.
:::

::: definition 1 Suite numérique
Une **suite numérique** $u$ associe à chaque entier naturel $n$ (à partir d'un certain rang $n_0$) un nombre réel noté $u_n$.
- $u_n$ est le **terme de rang $n$** (ou terme d'indice $n$) ;
- la suite se note $u$ ou $(u_n)$, ou $(u_n)_{n \ge n_0}$ ;
- $u_{n_0}$ est le **premier terme**.
@pause
Attention : $(u_n)$ désigne la suite tout entière, alors que $u_n$ est un seul nombre.
:::

::: definition 2 Suite définie de façon explicite
La suite est définie **de façon explicite** lorsque $u_n$ s'exprime directement en fonction de $n$ :
$$ u_n = f(n) $$
où $f$ est une fonction définie sur $[n_0 ; +\infty[$.
@pause
On calcule alors n'importe quel terme **directement**, sans connaître les précédents.
:::

::: exemple 1 Calculer des termes d'une suite explicite
Soit $(u_n)$ définie pour $n \ge 0$ par $u_n = \dfrac{2n - 1}{n + 1}$.
$$
u_0 &= \frac{-1}{1} = -1 \\
u_1 &= \frac{1}{2} \\
u_{10} &= \frac{19}{11}
$$
@pause
On peut aussi calculer $u_{n+1}$ en remplaçant $n$ par $n + 1$ :
$$ u_{n+1} = \frac{2(n + 1) - 1}{(n + 1) + 1} = \frac{2n + 1}{n + 2} $$
@pause
Ne pas confondre $u_{n+1}$ (le terme suivant) et $u_n + 1$ (le terme augmenté de 1).
:::

::: definition 3 Suite définie par récurrence
La suite est définie **par récurrence** lorsqu'on donne :
- le **premier terme** $u_0$ (ou $u_{n_0}$) ;
- une **relation de récurrence** qui permet de calculer chaque terme à partir du précédent :
$$ u_{n+1} = f(u_n) $$
@pause
Pour calculer $u_{10}$, il faut d'abord calculer $u_1$, $u_2$, …, $u_9$.
:::

::: exemple 2 Récurrence affine et récurrence homographique
Au programme, $f$ est le plus souvent **affine**, $f(x) = ax + b$, ou **homographique**, $f(x) = \dfrac{ax + b}{cx + d}$.
@pause
**Affine** : $u_0 = 1$ et $u_{n+1} = 2u_n - 3$.
$$
u_1 &= 2 \times 1 - 3 = -1 \\
u_2 &= 2 \times (-1) - 3 = -5 \\
u_3 &= 2 \times (-5) - 3 = -13
$$
@pause
**Homographique** : $v_0 = 1$ et $v_{n+1} = \dfrac{v_n}{v_n + 1}$.
$$
v_1 &= \frac{1}{2} \\
v_2 &= \frac{1/2}{3/2} = \frac{1}{3} \\
v_3 &= \frac{1/3}{4/3} = \frac{1}{4}
$$
@pause
On devine $v_n = \dfrac{1}{n + 1}$ : on saura le démontrer au cours 6, avec le raisonnement par récurrence.
:::

::: definition 4 Récurrence d'ordre 2
Une suite peut aussi être définie par ses **deux premiers termes** et une relation qui donne chaque terme à partir des **deux précédents** :
$$ u_{n+2} = \alpha\,u_{n+1} + \beta\,u_n $$
avec $\alpha$ et $\beta$ réels.
:::

::: exemple 3 La suite de Fibonacci
$F_0 = 0$, $F_1 = 1$ et $F_{n+2} = F_{n+1} + F_n$.
@pause
Chaque terme est la somme des deux précédents :
$$ 0,\; 1,\; 1,\; 2,\; 3,\; 5,\; 8,\; 13,\; 21,\; 34,\; \dots $$
> prof: Fibonacci l'a introduite en 1202 pour compter des couples de lapins. On la retrouve dans les spirales des tournesols et des pommes de pin.
:::

::: definition 5 Représentation graphique
- Pour une suite **explicite** $u_n = f(n)$, on place les points de coordonnées $(n ; u_n)$. Ce sont des points isolés de la courbe de $f$.
- Pour une suite **récurrente** $u_{n+1} = f(u_n)$, on trace la courbe de $f$ et la droite $y = x$, puis on construit les termes **en escalier** sur l'axe des abscisses.
:::

::: exemple 4 Construire les termes en escalier
Soit $u_0 = 0$ et $u_{n+1} = \dfrac{1}{2}u_n + 2$, donc $f(x) = \dfrac{1}{2}x + 2$.
@pause
On part de $u_0$ sur l'axe des abscisses. On monte jusqu'à la courbe : l'ordonnée est $f(u_0) = u_1$. On rejoint la droite $y = x$ horizontalement pour ramener $u_1$ sur l'axe des abscisses, et on recommence.
@courbe
x: -0.5 ; 5
y: -0.5 ; 5
repere: orthonorme
grille: oui
fonction: 0.5x + 2 | \mathcal{C}_f
droite: x | y = x
pause
escalier: 0 ; 5 | u
@fin
@pause
Les termes se rapprochent de $4$, abscisse du point où la courbe coupe la droite $y = x$.
:::

::: etape A2 Faire varier la relation de récurrence
On construit les dix premiers termes de $u_{n+1} = a\,u_n + b$. Changez $a$, $b$ et $u_0$ : les termes s'approchent-ils toujours d'un même nombre ?
> prof: Avec a = 0,5, b = 1 et u₀ = 0, les termes montent vers 2. Avec a = −0,5 et b = 2, ils oscillent autour de 4/3. Tirer u₀ au départ : la limite ne dépend pas de u₀. Utiliser le pas à pas (touches . et ,).
@animation
modele: suite | a=0.5 ; b=1 ; u0=0
@fin
:::

::: conclusion À retenir
- Une suite est **explicite** si $u_n = f(n)$ : on calcule tout terme directement.
- Une suite est **récurrente** si l'on donne $u_0$ et $u_{n+1} = f(u_n)$ : on calcule les termes de proche en proche.
- $u_{n+1}$ est le terme suivant, à ne pas confondre avec $u_n + 1$.
- Les termes d'une suite récurrente se construisent en escalier avec la courbe de $f$ et la droite $y = x$.
:::

::: question 1 Termes d'une suite explicite
Soit $u_n = n^2 - 3n + 1$ pour $n \ge 0$.
1. Calculer $u_0$, $u_1$, $u_2$ et $u_5$.
2. Exprimer $u_{n+1}$ en fonction de $n$, puis calculer $u_{n+1} - u_n$.
:::

::: etape 1.1 Correction
1. $u_0 = 1$, $u_1 = 1 - 3 + 1 = -1$, $u_2 = 4 - 6 + 1 = -1$ et $u_5 = 25 - 15 + 1 = 11$.
@pause
2. On remplace $n$ par $n + 1$ :
$$
u_{n+1} &= (n + 1)^2 - 3(n + 1) + 1 \\
&= n^2 + 2n + 1 - 3n - 3 + 1 \\
&= n^2 - n - 1
$$
@pause
$$ u_{n+1} - u_n = (n^2 - n - 1) - (n^2 - 3n + 1) = 2n - 2 $$
:::

::: conclusion 1
$u_{n+1} = n^2 - n - 1$ et $u_{n+1} - u_n = 2n - 2$.
:::

::: question 2 Termes d'une suite récurrente
Soit $(u_n)$ définie par $u_0 = 2$ et $u_{n+1} = \dfrac{u_n + 3}{u_n + 1}$. Calculer $u_1$, $u_2$ et $u_3$ sous forme de fractions.
:::

::: etape 2.1 Correction
$$ u_1 = \frac{2 + 3}{2 + 1} = \frac{5}{3} $$
@pause
$$ u_2 = \frac{\frac{5}{3} + 3}{\frac{5}{3} + 1} = \frac{\frac{14}{3}}{\frac{8}{3}} = \frac{14}{8} = \frac{7}{4} $$
@pause
$$ u_3 = \frac{\frac{7}{4} + 3}{\frac{7}{4} + 1} = \frac{\frac{19}{4}}{\frac{11}{4}} = \frac{19}{11} $$
> prof: Faire remarquer que les termes semblent se rapprocher de √3 ≈ 1,732 : c'est le nombre ℓ positif tel que (ℓ + 3)/(ℓ + 1) = ℓ.
:::

::: conclusion 2
$u_1 = \dfrac{5}{3}$, $u_2 = \dfrac{7}{4}$ et $u_3 = \dfrac{19}{11}$.
:::

::: question 3 Une récurrence d'ordre 2
Soit $(w_n)$ définie par $w_0 = 1$, $w_1 = 3$ et $w_{n+2} = 3w_{n+1} - 2w_n$.
1. Calculer $w_2$, $w_3$ et $w_4$.
2. Conjecturer une expression de $w_n$ en fonction de $n$.
:::

::: etape 3.1 Correction
1.
$$
w_2 &= 3 \times 3 - 2 \times 1 = 7 \\
w_3 &= 3 \times 7 - 2 \times 3 = 15 \\
w_4 &= 3 \times 15 - 2 \times 7 = 31
$$
@pause
2. On remarque que $1 = 2 - 1$, $3 = 4 - 1$, $7 = 8 - 1$, $15 = 16 - 1$ et $31 = 32 - 1$.
@pause
On conjecture $w_n = 2^{n+1} - 1$.
:::

::: conclusion 3
$w_2 = 7$, $w_3 = 15$, $w_4 = 31$, et l'on conjecture $w_n = 2^{n+1} - 1$.
:::

::: question 4 Modéliser une situation
Un médicament est injecté à un patient. La première dose est de $10$ mL. Chaque heure, le corps élimine $20\,\%$ du produit présent, puis on réinjecte $2$ mL.
On note $q_n$ la quantité de produit, en mL, après $n$ heures, avec $q_0 = 10$.
1. Exprimer $q_{n+1}$ en fonction de $q_n$.
2. Calculer $q_1$ et $q_2$.
:::

::: etape 4.1 Correction
1. Éliminer $20\,\%$, c'est garder $80\,\%$, donc multiplier par $0{,}8$. Puis on ajoute $2$ mL :
$$ q_{n+1} = 0{,}8\,q_n + 2 $$
@pause
2.
$$
q_1 &= 0{,}8 \times 10 + 2 = 10 \\
q_2 &= 0{,}8 \times 10 + 2 = 10
$$
@pause
La quantité reste constante : $10$ mL est un **point fixe**, car $0{,}8 \times 10 + 2 = 10$.
:::

::: conclusion 4
$q_{n+1} = 0{,}8\,q_n + 2$ et $q_1 = q_2 = 10$ : la quantité reste égale à $10$ mL.
:::
