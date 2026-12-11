---
id: suites-rattrapage-2026-ex1
titre: Rattrapage 2026 — Exercice 1
chapitre: Suites numériques
niveau: 2ème Bac
---

::: enonce Suite liée à l'étude d'une fonction
On considère la fonction $f$ définie sur $\mathbb{R}$ par $f(x) = x - \ln 2 + \ln(1 + e^{-2x})$ et la suite $(u_n)$ définie par $u_0 = \ln 2$ et $u_{n+1} = f(u_n)$ pour tout $n \in \mathbb{N}$.
1. Montrer par récurrence que $0 \le u_n \le \ln 2$ pour tout $n \in \mathbb{N}$.
2. Montrer que la suite $(u_n)$ est décroissante.
3. En déduire que $(u_n)$ est convergente et déterminer sa limite.
:::

::: note Lecture active
Avant de commencer, relevons les **trois données** de l'énoncé :
- la fonction $f(x) = x - \ln 2 + \ln(1 + e^{-2x})$, définie sur $\mathbb{R}$ ;
- le premier terme $u_0 = \ln 2 \approx 0{,}69$ ;
- la relation de récurrence $u_{n+1} = f(u_n)$.
> prof: entourer les trois données au stylet (touche D) avant de lancer la question 1.
:::

::: question 1
Montrer par récurrence que $0 \le u_n \le \ln 2$ pour tout $n \in \mathbb{N}$.
:::

::: etape 1.1 Monotonie de f
Pour conserver le sens des inégalités dans l'hérédité, montrons d'abord que $f$ est **croissante** sur $[0, \ln 2]$.
La fonction $f$ est dérivable sur $\mathbb{R}$ et pour tout réel $x$ :
$$
f'(x) &= 1 + \frac{-2e^{-2x}}{1 + e^{-2x}} \\
      &= \frac{1 + e^{-2x} - 2e^{-2x}}{1 + e^{-2x}} \\
      &= \frac{1 - e^{-2x}}{1 + e^{-2x}}
$$
@pause
Pour $x \ge 0$ : $-2x \le 0$ donc $e^{-2x} \le e^{0} = 1$, d'où $1 - e^{-2x} \ge 0$.
Comme $1 + e^{-2x} > 0$, on obtient $f'(x) \ge 0$ sur $[0, +\infty[$. De même $f'(x) \le 0$ pour $x \le 0$, d'où le tableau :
@tableau
x: -\infty ; 0 ; +\infty
signe f'(x): - ; 0 ; +
variation f(x): h:+\infty ; b:0 ; h:+\infty
@fin
Donc **la fonction $f$ est croissante sur $[0, \ln 2]$**.
> prof: demander aux élèves pourquoi on a besoin de la croissance de f.
:::

::: etape 1.2 Initialisation
Pour $n = 0$, on a $u_0 = \ln 2$.
Or $2 > 1$ donc $\ln 2 > \ln 1 = 0$, et bien sûr $\ln 2 \le \ln 2$.
Ainsi $0 \le u_0 \le \ln 2$ : la propriété est **vraie au rang 0**.
:::

::: etape 1.3 Hérédité
Soit $n \in \mathbb{N}$. **Supposons** que $0 \le u_n \le \ln 2$ *(hypothèse de récurrence)* et **montrons** que $0 \le u_{n+1} \le \ln 2$.
Comme $f$ est croissante sur $[0, \ln 2]$, on applique $f$ à l'encadrement :
$$ 0 \le u_n \le \ln 2 \implies f(0) \le f(u_n) \le f(\ln 2) $$
@pause
Calculons les images des deux bornes :
$$
f(0) &= 0 - \ln 2 + \ln(1 + e^{0}) \\
     &= -\ln 2 + \ln 2 \\
     &= 0
$$
$$
f(\ln 2) &= \ln 2 - \ln 2 + \ln\left(1 + e^{-2\ln 2}\right) \\
         &= \ln\left(1 + \frac{1}{4}\right) \\
         &= \ln\left(\frac{5}{4}\right)
$$
Or $\frac{5}{4} < 2$ et $\ln$ est croissante sur $]0, +\infty[$, donc $\ln\left(\frac{5}{4}\right) \le \ln 2$.
On en déduit $0 \le u_{n+1} \le \ln\left(\frac{5}{4}\right) \le \ln 2$, soit $0 \le u_{n+1} \le \ln 2$.
> prof: insister sur e^{-2 ln 2} = 1/4 — beaucoup d'élèves se trompent ici.
:::

::: conclusion 1.4 Conclusion
D'après le principe de récurrence :
$$ \forall n \in \mathbb{N},\quad 0 \le u_n \le \ln 2 $$
:::

::: question 2
Montrer que la suite $(u_n)$ est décroissante.
:::

::: etape 2.1 Signe de la différence
Étudions le signe de $u_{n+1} - u_n$ pour tout $n \in \mathbb{N}$ :
$$
u_{n+1} - u_n &= f(u_n) - u_n \\
              &= \left(u_n - \ln 2 + \ln(1 + e^{-2u_n})\right) - u_n \\
              &= \ln(1 + e^{-2u_n}) - \ln 2
$$
@pause
D'après la question 1, $u_n \ge 0$. Procédons par étapes :
- $u_n \ge 0 \implies -2u_n \le 0 \implies e^{-2u_n} \le 1$ ;
- en ajoutant 1 : $1 + e^{-2u_n} \le 2$ ;
- par croissance de $\ln$ : $\ln(1 + e^{-2u_n}) \le \ln 2$.

Donc $u_{n+1} - u_n \le 0$.
> prof: faire deviner le signe avant de dérouler les inégalités.
:::

::: conclusion 2.2 Conclusion
Pour tout $n \in \mathbb{N}$, $u_{n+1} \le u_n$ : **la suite $(u_n)$ est décroissante**.
:::

::: question 3
En déduire que la suite $(u_n)$ est convergente et déterminer sa limite.
:::

::: etape 3.1 Convergence
Réunissons les résultats précédents :
- $(u_n)$ est **décroissante** *(question 2)* ;
- $(u_n)$ est **minorée par 0** *(question 1)*.

D'après le théorème de la convergence monotone, $(u_n)$ **converge** vers une limite $\ell \in [0, \ln 2]$.
:::

::: rappel Méthode
Si $u_{n+1} = f(u_n)$, que $f$ est continue sur $I$, que $f(I) \subset I$, que $u_0 \in I$ et que $(u_n)$ converge vers $\ell$, alors $\ell$ vérifie $f(\ell) = \ell$.
:::

::: etape 3.2 Calcul de la limite
Ici $f$ est **continue** sur $I = [0, \ln 2]$, $f(I) \subset I$ *(question 1)* et $u_0 \in I$. Donc $\ell$ est solution de $f(\ell) = \ell$ :
$$ f(\ell) = \ell \iff \ell - \ln 2 + \ln(1 + e^{-2\ell}) = \ell \iff \ln(1 + e^{-2\ell}) = \ln 2 $$
@pause
La fonction $\ln$ est une bijection de $]0, +\infty[$ sur $\mathbb{R}$, donc :
$$ 1 + e^{-2\ell} = 2 \iff e^{-2\ell} = 1 \iff -2\ell = 0 \iff \ell = 0 $$
:::

::: conclusion 3.3 Conclusion
La suite $(u_n)$ converge vers $0$ :
$$ \lim_{n \to +\infty} u_n = 0 $$
:::

::: note Illustration graphique
On place les premiers termes avec la courbe de $f$ et la droite $y = x$ :
@courbe
x: -0.1 ; 0.8
y: -0.1 ; 0.8
repere: orthonorme
fonction: x - ln(2) + ln(1 + e^(-2x)) | \mathcal{C}_f
droite: x
pause
escalier: ln(2) ; 3 | u
@fin
Les termes se rapprochent très vite de $0$, le point fixe de $f$.
> prof: montrer que l'escalier « descend » vers l'intersection de la courbe et de la droite.
:::
