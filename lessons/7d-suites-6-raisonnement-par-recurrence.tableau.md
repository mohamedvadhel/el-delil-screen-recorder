---
id: 7d-suites-6
titre: Suites numériques 6 · Raisonnement par récurrence
chapitre: Suites numériques
niveau: 7e D (sciences de la nature)
---

::: etape A1 Une rangée de dominos
On aligne des dominos debout. Pour être sûr qu'ils tombent **tous**, deux conditions suffisent :
- le **premier** domino tombe ;
- **chaque** domino qui tombe fait tomber le **suivant**.
@pause
Le curseur « pousse » dit si l'on pousse le premier domino. Le curseur $d$ règle l'écart entre deux dominos, qui mesurent $1{,}5$.
@animation
modele: libre
titre: Effet domino
duree: 5.4
param: pousse ; 0 ; 1 ; 1 ; 1
param: d ; 0.8 ; 2 ; 0.1 ; 1
relation: c ; (abs((1.5-d)*20)-abs((1.5-d)*20-1)+1)/2
relation: r ; 0.99*(abs(d/1.5)-abs(d/1.5-1)+1)/2
relation: ang ; atan(r/sqrt(1-r^2))
relation: aa ; pousse*(c*ang+(1-c)*pi/2)*(abs(t/0.6)-abs(t/0.6-1)+1)/2
relation: ab ; pousse*c*ang*(abs(t/0.6-1)-abs(t/0.6-2)+1)/2
relation: ac ; pousse*c*ang*(abs(t/0.6-2)-abs(t/0.6-3)+1)/2
relation: ad ; pousse*c*ang*(abs(t/0.6-3)-abs(t/0.6-4)+1)/2
relation: af ; pousse*c*ang*(abs(t/0.6-4)-abs(t/0.6-5)+1)/2
relation: ag ; pousse*c*ang*(abs(t/0.6-5)-abs(t/0.6-6)+1)/2
relation: ah ; pousse*c*ang*(abs(t/0.6-6)-abs(t/0.6-7)+1)/2
relation: ai ; pousse*c*(pi/2)*(abs(t/0.6-7)-abs(t/0.6-8)+1)/2
ligne: -0.5 ; 0 ; 7*d+2 ; 0
ligne: 0 ; 0 ; 1.5*sin(aa) ; 1.5*cos(aa)
ligne: d ; 0 ; d+1.5*sin(ab) ; 1.5*cos(ab)
ligne: 2*d ; 0 ; 2*d+1.5*sin(ac) ; 1.5*cos(ac)
ligne: 3*d ; 0 ; 3*d+1.5*sin(ad) ; 1.5*cos(ad)
ligne: 4*d ; 0 ; 4*d+1.5*sin(af) ; 1.5*cos(af)
ligne: 5*d ; 0 ; 5*d+1.5*sin(ag) ; 1.5*cos(ag)
ligne: 6*d ; 0 ; 6*d+1.5*sin(ah) ; 1.5*cos(ah)
ligne: 7*d ; 0 ; 7*d+1.5*sin(ai) ; 1.5*cos(ai)
point: P ; 1.5*sin(aa) ; 1.5*cos(aa)
legende: init ; -0.3 ; -0.35
mesure: dernier ; ai*180/pi ; °
repere: 5
@fin
> prof: Réglages de départ : tout tombe, et la mesure, l'angle du dernier domino, atteint 90° à la pause. Mettre pousse à 0 : rien ne tombe, l'initialisation manque. Remettre pousse à 1 et écarter les dominos à d = 1,5 ou plus : le premier tombe à plat sans toucher le deuxième, l'hérédité manque.
:::

::: theoreme 1 Principe de récurrence
Soit $P(n)$ une propriété qui dépend d'un entier naturel $n$, et $n_0$ un entier. Si :
- **initialisation** : $P(n_0)$ est vraie ;
- **hérédité** : pour tout $n \ge n_0$, si $P(n)$ est vraie, alors $P(n + 1)$ est vraie ;
@pause
alors **conclusion** : $P(n)$ est vraie pour tout entier $n \ge n_0$.
@pause
L'initialisation pousse le premier domino ; l'hérédité garantit que chaque domino fait tomber le suivant.
:::

::: methode 1 Rédiger une récurrence
1. **Énoncer** la propriété : « Pour tout $n \ge n_0$, on note $P(n)$ : … ».
2. **Initialisation** : vérifier $P(n_0)$ par un calcul.
3. **Hérédité** : on fixe un entier $n \ge n_0$ et on **suppose** $P(n)$ vraie (c'est l'**hypothèse de récurrence**). On démontre $P(n + 1)$ en **utilisant** cette hypothèse.
4. **Conclusion** : « $P(n_0)$ est vraie et $P$ est héréditaire, donc $P(n)$ est vraie pour tout $n \ge n_0$. »
:::

::: exemple 1 Une formule de somme
Montrons que, pour tout $n \ge 1$, $P(n)$ : $1 + 2 + \dots + n = \dfrac{n(n + 1)}{2}$.
@pause
**Initialisation** : pour $n = 1$, le membre de gauche vaut $1$ et celui de droite $\dfrac{1 \times 2}{2} = 1$. $P(1)$ est vraie.
@pause
**Hérédité** : on suppose $1 + \dots + n = \dfrac{n(n + 1)}{2}$. Alors :
$$
1 + \dots + n + (n + 1) &= \frac{n(n + 1)}{2} + (n + 1) \\
&= \frac{(n + 1)(n + 2)}{2}
$$
C'est exactement $P(n + 1)$.
@pause
**Conclusion** : $P(n)$ est vraie pour tout $n \ge 1$.
:::

::: exemple 2 Étudier une suite récurrente
Soit $u_0 = 0$ et $u_{n+1} = \dfrac{1}{2}u_n + 2$. Montrons que, pour tout $n$, $P(n)$ : $0 \le u_n \le u_{n+1} \le 4$.
@pause
**Initialisation** : $u_0 = 0$ et $u_1 = 2$, donc $0 \le u_0 \le u_1 \le 4$.
@pause
**Hérédité** : on suppose $0 \le u_n \le u_{n+1} \le 4$. La fonction $f(x) = \dfrac{1}{2}x + 2$ est croissante, donc elle conserve l'ordre :
$$ f(0) \le f(u_n) \le f(u_{n+1}) \le f(4) \quad \text{soit} \quad 2 \le u_{n+1} \le u_{n+2} \le 4 $$
Et comme $0 \le 2$, $P(n + 1)$ est vraie.
@pause
**Conclusion** : $(u_n)$ est croissante et majorée par $4$. C'est le résultat admis au cours 3, qui donnait la limite $4$.
:::

::: exemple 3 Une inégalité
Montrons que, pour tout $n \ge 0$, $2^n \ge n + 1$.
@pause
**Initialisation** : $2^0 = 1 \ge 0 + 1$.
@pause
**Hérédité** : on suppose $2^n \ge n + 1$. Alors $2^{n+1} = 2 \times 2^n \ge 2(n + 1) = 2n + 2 \ge n + 2$, car $n \ge 0$.
@pause
**Conclusion** : $2^n \ge n + 1$ pour tout $n \ge 0$.
:::

::: note L'initialisation est indispensable
Soit $P(n)$ : « $4^n + 1$ est divisible par $3$ ». L'hérédité est vraie : si $4^n + 1 = 3k$, alors
$$ 4^{n+1} + 1 = 4(4^n + 1) - 3 = 3(4k - 1) $$
@pause
Pourtant $P(0)$ est fausse, car $4^0 + 1 = 2$, et en fait $P(n)$ n'est **jamais** vraie : $4^n + 1$ laisse toujours le reste $2$ dans la division par $3$.
@pause
Sans le premier domino, rien ne tombe.
:::

::: conclusion À retenir
- Une récurrence a trois parties : **initialisation**, **hérédité**, **conclusion**.
- Dans l'hérédité, on suppose $P(n)$ vraie pour **un** entier $n$ fixé et on en déduit $P(n + 1)$.
- Il faut **utiliser** l'hypothèse de récurrence ; si on ne s'en sert pas, la récurrence est inutile ou fausse.
- Pour une suite $u_{n+1} = f(u_n)$ avec $f$ croissante, on encadre $u_n$ puis on applique $f$, qui conserve l'ordre.
:::

::: question 1 Somme des carrés
Montrer par récurrence que, pour tout $n \ge 1$ :
$$ 1^2 + 2^2 + \dots + n^2 = \frac{n(n + 1)(2n + 1)}{6} $$
:::

::: etape 1.1 Correction
**Initialisation** : pour $n = 1$, $1^2 = 1$ et $\dfrac{1 \times 2 \times 3}{6} = 1$.
@pause
**Hérédité** : on suppose la formule vraie au rang $n$. Alors :
$$
1^2 + \dots + n^2 + (n + 1)^2 &= \frac{n(n + 1)(2n + 1)}{6} + (n + 1)^2 \\
&= \frac{(n + 1)\left[n(2n + 1) + 6(n + 1)\right]}{6} \\
&= \frac{(n + 1)(2n^2 + 7n + 6)}{6} \\
&= \frac{(n + 1)(n + 2)(2n + 3)}{6}
$$
@pause
On reconnaît la formule au rang $n + 1$, car $2(n + 1) + 1 = 2n + 3$.
@pause
**Conclusion** : la formule est vraie pour tout $n \ge 1$.
:::

::: conclusion 1
Pour tout $n \ge 1$, $1^2 + 2^2 + \dots + n^2 = \dfrac{n(n + 1)(2n + 1)}{6}$.
:::

::: question 2 Terme général d'une suite récurrente
Soit $u_0 = 2$ et $u_{n+1} = 2u_n - 1$. Calculer $u_1$, $u_2$, $u_3$, conjecturer $u_n$ et le démontrer.
:::

::: etape 2.1 Correction
$u_1 = 3$, $u_2 = 5$, $u_3 = 9$ : on conjecture $u_n = 2^n + 1$.
@pause
**Initialisation** : $u_0 = 2 = 2^0 + 1$.
@pause
**Hérédité** : on suppose $u_n = 2^n + 1$. Alors :
$$ u_{n+1} = 2(2^n + 1) - 1 = 2^{n+1} + 1 $$
@pause
**Conclusion** : $u_n = 2^n + 1$ pour tout $n \ge 0$.
:::

::: conclusion 2
Pour tout $n \ge 0$, $u_n = 2^n + 1$.
:::

::: question 3 Inégalité de Bernoulli
Soit $a$ un réel positif. Montrer que, pour tout $n \ge 0$, $(1 + a)^n \ge 1 + na$.
:::

::: etape 3.1 Correction
**Initialisation** : $(1 + a)^0 = 1 \ge 1 + 0$.
@pause
**Hérédité** : on suppose $(1 + a)^n \ge 1 + na$. On multiplie par $1 + a > 0$, ce qui conserve le sens :
$$
(1 + a)^{n+1} &\ge (1 + na)(1 + a) \\
&= 1 + (n + 1)a + na^2 \\
&\ge 1 + (n + 1)a
$$
car $na^2 \ge 0$.
@pause
**Conclusion** : $(1 + a)^n \ge 1 + na$ pour tout $n \ge 0$.
> prof: Application : avec q = 1 + a > 1, on obtient qⁿ ≥ 1 + na, qui tend vers +∞. C'est la preuve de la limite de qⁿ vue au cours 5.
:::

::: conclusion 3
Pour tout $a \ge 0$ et tout $n \ge 0$, $(1 + a)^n \ge 1 + na$.
:::

::: question 4 Encadrer une suite récurrente
Soit $u_0 = 1$ et $u_{n+1} = \sqrt{u_n + 6}$. Montrer que, pour tout $n$, $1 \le u_n \le u_{n+1} \le 3$.
:::

::: etape 4.1 Correction
On note $f(x) = \sqrt{x + 6}$, croissante sur $[-6 ; +\infty[$.
@pause
**Initialisation** : $u_0 = 1$ et $u_1 = \sqrt{7} \approx 2{,}65$, donc $1 \le u_0 \le u_1 \le 3$.
@pause
**Hérédité** : on suppose $1 \le u_n \le u_{n+1} \le 3$. Comme $f$ est croissante :
$$ f(1) \le f(u_n) \le f(u_{n+1}) \le f(3) \quad \text{soit} \quad \sqrt{7} \le u_{n+1} \le u_{n+2} \le 3 $$
Et $\sqrt{7} \ge 1$, donc la propriété est vraie au rang $n + 1$.
@pause
**Conclusion** : la propriété est vraie pour tout $n$.
> prof: C'est le résultat admis dans l'exercice 3 du cours 3 : la suite est croissante et majorée par 3, et sa limite est 3.
:::

::: conclusion 4
Pour tout $n \ge 0$, $1 \le u_n \le u_{n+1} \le 3$ : $(u_n)$ est croissante et majorée par $3$.
:::
