---
id: 7d-suites-5
titre: Suites numériques 5 · Suites géométriques
chapitre: Suites numériques
niveau: 7e D (sciences de la nature)
---

::: etape A1 Une balle qui rebondit
On lâche une balle d'une hauteur de $2$ m. À chaque rebond, elle remonte à $80\,\%$ de la hauteur précédente.
@pause
On note $h_n$ la hauteur atteinte après le $n$-ième rebond, avec $h_0 = 2$. Remonter à $80\,\%$, c'est multiplier par $0{,}8$ :
$$ h_{n+1} = 0{,}8\,h_n $$
@pause
On passe d'un terme au suivant en **multipliant toujours par le même nombre** : c'est une suite géométrique.
@animation
modele: libre
titre: Balle qui rebondit
variable: n ; 0 ; 7 ; Numéro du rebond ; discret
param: q ; 0.5 ; 0.9 ; 0.1 ; 0.8
param: h ; 1 ; 3 ; 0.5 ; 2 ; m
notation: h ; h_0
ligne: -0.3 ; 0 ; 8.3 ; 0
ligne: 0 ; 0 ; 0 ; 3.2
legende: sol ; 7.8 ; -0.3
ligne: 0 ; h*q^0*1 ; 0.125 ; h*q^0*0.9375 ; 0.25 ; h*q^0*0.75 ; 0.375 ; h*q^0*0.4375 ; 0.5 ; h*q^0*0
ligne: 0.5 ; h*q^1*0 ; 0.75 ; h*q^1*0.75 ; 1 ; h*q^1*1 ; 1.25 ; h*q^1*0.75 ; 1.5 ; h*q^1*0
ligne: 1.5 ; h*q^2*0 ; 1.75 ; h*q^2*0.75 ; 2 ; h*q^2*1 ; 2.25 ; h*q^2*0.75 ; 2.5 ; h*q^2*0
ligne: 2.5 ; h*q^3*0 ; 2.75 ; h*q^3*0.75 ; 3 ; h*q^3*1 ; 3.25 ; h*q^3*0.75 ; 3.5 ; h*q^3*0
ligne: 3.5 ; h*q^4*0 ; 3.75 ; h*q^4*0.75 ; 4 ; h*q^4*1 ; 4.25 ; h*q^4*0.75 ; 4.5 ; h*q^4*0
ligne: 4.5 ; h*q^5*0 ; 4.75 ; h*q^5*0.75 ; 5 ; h*q^5*1 ; 5.25 ; h*q^5*0.75 ; 5.5 ; h*q^5*0
ligne: 5.5 ; h*q^6*0 ; 5.75 ; h*q^6*0.75 ; 6 ; h*q^6*1 ; 6.25 ; h*q^6*0.75 ; 6.5 ; h*q^6*0
ligne: 6.5 ; h*q^7*0 ; 6.75 ; h*q^7*0.75 ; 7 ; h*q^7*1 ; 7.25 ; h*q^7*0.75 ; 7.5 ; h*q^7*0
point: B ; t ; h*q^t
ligne: t ; 0 ; t ; h*q^t
mesure: haut ; h*q^t ; m
notation: h_n
courbe: non
repere: 3
@fin
> prof: La mesure donne la hauteur du rebond en cours. Avec q = 0,8 et h = 2, la pause tombe sur le troisième rebond : 2 × 0,8³ ≈ 1,02 m. Baisser q à 0,5 : la balle s'arrête beaucoup plus vite.
:::

::: definition 1 Suite géométrique
Une suite $(u_n)$ est **géométrique** s'il existe un réel $q$ tel que, pour tout $n$ :
$$ u_{n+1} = q\,u_n $$
Le nombre $q$ est la **raison** de la suite.
@pause
Pour montrer qu'une suite **à termes non nuls** est géométrique, on calcule $\dfrac{u_{n+1}}{u_n}$ et on vérifie que le résultat **ne dépend pas de $n$**.
:::

::: propriete 1 Terme général
Si $(u_n)$ est géométrique de raison $q$, alors pour tous entiers $n$ et $p$ :
$$
u_n &= u_0 \times q^n \\
u_n &= u_p \times q^{n - p}
$$
@pause
Pour la balle : $h_n = 2 \times 0{,}8^n$, donc $h_5 = 2 \times 0{,}8^5 \approx 0{,}66$ m.
:::

::: propriete 2 Limite des puissances d'un réel
$$
q > 1 &: \quad \lim_{n \to +\infty} q^n = +\infty \\
q = 1 &: \quad q^n = 1 \text{ pour tout } n \\
-1 < q < 1 &: \quad \lim_{n \to +\infty} q^n = 0 \\
q \le -1 &: \quad (q^n) \text{ n'a pas de limite}
$$
@pause
On en déduit la limite de $u_n = u_0\,q^n$ quand $u_0 \ne 0$ : par exemple si $q > 1$ et $u_0 > 0$, $\lim u_n = +\infty$.
:::

::: propriete 3 Sens de variation
Soit $u_n = u_0\,q^n$ avec $u_0 > 0$.
- Si $q > 1$, la suite est strictement croissante.
- Si $0 < q < 1$, la suite est strictement décroissante.
- Si $q < 0$, les termes changent de signe à chaque rang : la suite n'est pas monotone.
@pause
Si $u_0 < 0$, les sens de variation sont inversés.
:::

::: propriete 4 Somme de termes consécutifs
Pour $q \ne 1$ et pour tout $n$ :
$$ 1 + q + q^2 + \dots + q^n = \frac{1 - q^{n+1}}{1 - q} $$
@pause
Plus généralement, pour une suite géométrique de raison $q \ne 1$ :
$$ S = \text{premier terme} \times \frac{1 - q^{\text{nombre de termes}}}{1 - q} $$
:::

::: demonstration 1 Pourquoi la formule est vraie
On note $S = 1 + q + \dots + q^n$ et on multiplie par $q$ :
$$
S &= 1 + q + q^2 + \dots + q^n \\
qS &= q + q^2 + \dots + q^n + q^{n+1}
$$
@pause
En soustrayant, presque tous les termes s'éliminent :
$$ S - qS = 1 - q^{n+1} \qquad \text{donc} \qquad S = \frac{1 - q^{n+1}}{1 - q} $$
:::

::: exemple 1 Calculer une somme
Calculer $S = 3 + 6 + 12 + \dots + 768$.
@pause
C'est une suite géométrique de premier terme $3$ et de raison $2$. On a $768 = 3 \times 2^8$, donc il y a $9$ termes (de $2^0$ à $2^8$).
$$ S = 3 \times \frac{1 - 2^9}{1 - 2} = 3 \times 511 = 1\,533 $$
:::

::: methode 1 Suite arithmético-géométrique
Pour une suite $u_{n+1} = a\,u_n + b$ avec $a \ne 1$, on se ramène à une suite géométrique.
1. On cherche le **point fixe** $\ell$, solution de $\ell = a\ell + b$.
2. On pose $v_n = u_n - \ell$ et on montre que $v_{n+1} = a\,v_n$ : $(v_n)$ est géométrique de raison $a$.
3. On en déduit $v_n = v_0\,a^n$, puis $u_n = \ell + v_0\,a^n$.
@pause
Si $-1 < a < 1$, alors $a^n \to 0$ et $(u_n)$ converge vers $\ell$.
:::

::: etape A2 Le point fixe attire les termes
On reprend le modèle $u_{n+1} = a\,u_n + b$ avec $a = 0{,}5$ et $b = 2$, donc $\ell = 4$.
@pause
Quelle que soit la valeur de $u_0$, les termes se rapprochent de $4$. L'écart à $4$ est divisé par $2$ à chaque rang : c'est la suite géométrique $v_n = u_n - 4$.
> prof: Tirer u₀ de −5 à 5 : la limite ne change pas. Passer a à −0,5 : les termes oscillent autour du nouveau point fixe b/(1 − a).
@animation
modele: suite | a=0.5 ; b=2 ; u0=0
@fin
:::

::: conclusion À retenir
- Géométrique de raison $q$ : $u_{n+1} = q\,u_n$ ; terme général $u_n = u_0\,q^n = u_p\,q^{n-p}$.
- $q^n \to +\infty$ si $q > 1$ ; $q^n \to 0$ si $-1 < q < 1$ ; pas de limite si $q \le -1$.
- Somme : premier terme $\times \dfrac{1 - q^{\text{nombre de termes}}}{1 - q}$ pour $q \ne 1$.
- Pour $u_{n+1} = a\,u_n + b$ : point fixe $\ell$, puis $v_n = u_n - \ell$ est géométrique de raison $a$.
:::

::: question 1 Retrouver la raison
$(u_n)$ est une suite géométrique à termes positifs telle que $u_2 = 12$ et $u_5 = 96$.
1. Calculer la raison $q$ et le premier terme $u_0$.
2. Calculer $S = u_0 + u_1 + \dots + u_9$.
:::

::: etape 1.1 Correction
1. $u_5 = u_2 \times q^3$, donc $q^3 = \dfrac{96}{12} = 8$ et $q = 2$.
@pause
Puis $u_2 = u_0 \times q^2$, donc $12 = 4u_0$ et $u_0 = 3$.
@pause
2. De $u_0$ à $u_9$, il y a $10$ termes :
$$ S = 3 \times \frac{1 - 2^{10}}{1 - 2} = 3 \times 1\,023 = 3\,069 $$
:::

::: conclusion 1
$q = 2$, $u_0 = 3$, $u_n = 3 \times 2^n$ et $S = 3\,069$.
:::

::: question 2 Limites de suites géométriques
Donner la limite, si elle existe, de chaque suite.
1. $a_n = 5 \times \left(\dfrac{2}{3}\right)^n$
2. $b_n = -2 \times 1{,}5^n$
3. $c_n = 4 \times (-0{,}5)^n$
4. $d_n = (-3)^n$
:::

::: etape 2.1 Correction
1. $-1 < \dfrac{2}{3} < 1$, donc $\left(\dfrac{2}{3}\right)^n \to 0$ et $\lim a_n = 0$.
@pause
2. $1{,}5 > 1$, donc $1{,}5^n \to +\infty$, et en multipliant par $-2 < 0$ : $\lim b_n = -\infty$.
@pause
3. $-1 < -0{,}5 < 1$, donc $\lim c_n = 0$.
@pause
4. $-3 \le -1$ : la suite alterne $1$, $-3$, $9$, $-27$… et n'a pas de limite.
:::

::: conclusion 2
$\lim a_n = 0$, $\lim b_n = -\infty$, $\lim c_n = 0$, et $(d_n)$ n'a pas de limite.
:::

::: question 3 Refroidissement d'un thé
Un thé à $90$ °C refroidit dans une pièce à $20$ °C. Minute après minute, on modélise sa température par $\theta_0 = 90$ et $\theta_{n+1} = 0{,}8\,\theta_n + 4$.
1. On pose $v_n = \theta_n - 20$. Montrer que $(v_n)$ est géométrique.
2. Exprimer $\theta_n$ en fonction de $n$ et donner sa limite.
:::

::: etape 3.1 Correction
1.
$$
v_{n+1} &= \theta_{n+1} - 20 = 0{,}8\,\theta_n + 4 - 20 \\
&= 0{,}8\,\theta_n - 16 = 0{,}8\,(\theta_n - 20) = 0{,}8\,v_n
$$
@pause
$(v_n)$ est géométrique de raison $0{,}8$ et de premier terme $v_0 = 90 - 20 = 70$.
@pause
2. $v_n = 70 \times 0{,}8^n$, donc $\theta_n = 20 + 70 \times 0{,}8^n$.
@pause
Comme $-1 < 0{,}8 < 1$, $0{,}8^n \to 0$, donc $\lim \theta_n = 20$ : le thé finit à la température de la pièce.
:::

::: conclusion 3
$\theta_n = 20 + 70 \times 0{,}8^n$ et $\lim \theta_n = 20$ °C.
:::

::: question 4 La distance parcourue par la balle
La balle de l'activité est lâchée de $2$ m et remonte à chaque fois à $80\,\%$ de la hauteur précédente.
1. Montrer que la distance parcourue jusqu'au $(n + 1)$-ième contact avec le sol vaut $D_n = 2 + 16\,(1 - 0{,}8^n)$.
2. Vers quelle distance totale $D_n$ tend-elle ?
:::

::: etape 4.1 Correction
1. La balle descend d'abord de $2$ m. Puis, pour chaque rebond $k$ de $1$ à $n$, elle monte et redescend de $h_k = 2 \times 0{,}8^k$ :
$$ D_n = 2 + 2\,(h_1 + h_2 + \dots + h_n) $$
@pause
$h_1, \dots, h_n$ sont $n$ termes d'une suite géométrique de premier terme $h_1 = 1{,}6$ et de raison $0{,}8$ :
$$ h_1 + \dots + h_n = 1{,}6 \times \frac{1 - 0{,}8^n}{1 - 0{,}8} = 8\,(1 - 0{,}8^n) $$
@pause
Donc $D_n = 2 + 16\,(1 - 0{,}8^n)$.
@pause
2. $0{,}8^n \to 0$, donc $\lim D_n = 2 + 16 = 18$.
:::

::: conclusion 4
La distance parcourue tend vers $18$ m.
:::
