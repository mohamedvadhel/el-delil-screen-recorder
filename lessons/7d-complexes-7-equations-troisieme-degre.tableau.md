---
id: 7d-complexes-7
titre: Nombres complexes 7 · Équations du troisième degré
chapitre: Nombres complexes
niveau: 7e D (sciences de la nature)
---

::: rappel 1 Polynômes et racines
Un **polynôme** de degré $n$ s'écrit $P(z) = a_n z^n + \dots + a_1 z + a_0$ avec $a_n \neq 0$. Un nombre $z_0$ est une **racine** de $P$ lorsque $P(z_0) = 0$.
@pause
Pour résoudre $P(z) = 0$ quand $P$ est de degré 3, on se ramène à une équation du second degré, que l'on sait résoudre (cours 6).
:::

::: propriete 1 Factorisation par z − z₀
Si $z_0$ est une racine du polynôme $P$ de degré 3, alors il existe un polynôme $Q$ de degré 2 tel que
$$ P(z) = (z - z_0)\,Q(z) $$
@pause
Les solutions de $P(z) = 0$ sont alors $z_0$ et les solutions de $Q(z) = 0$.
:::

::: methode 1 Résoudre une équation du troisième degré
1. **Trouver une racine** $z_0$ : elle est donnée par l'énoncé, ou évidente (on essaie $1$, $-1$, $2$, $-2$, $i$, $-i$…), ou on cherche une racine réelle ou imaginaire pure comme le demande l'énoncé.
2. **Factoriser** $P(z) = (z - z_0)(az^2 + bz + c)$ par identification, par le tableau de Horner ou par division euclidienne.
3. **Résoudre** $az^2 + bz + c = 0$.
> prof: Le programme précise qu'une racine est toujours évidente ou donnée : on ne demande pas aux élèves de la deviner sans indication autre que les essais simples.
:::

::: exemple 1 Coefficients réels et racine évidente
Résolvons $P(z) = z^3 - 3z^2 + 4z - 2 = 0$.
@pause
**Racine évidente** : $P(1) = 1 - 3 + 4 - 2 = 0$, donc $1$ est racine.
@pause
**Factorisation par identification** : on cherche $a$, $b$, $c$ tels que $P(z) = (z - 1)(az^2 + bz + c)$.
$$ (z - 1)(az^2 + bz + c) = az^3 + (b - a)z^2 + (c - b)z - c $$
@pause
En identifiant avec $z^3 - 3z^2 + 4z - 2$ : $a = 1$, $b - a = -3$, $c - b = 4$ et $-c = -2$. Donc $a = 1$, $b = -2$ et $c = 2$.
@pause
$$ P(z) = (z - 1)\left(z^2 - 2z + 2\right) $$
@pause
**Second degré** : $\Delta = 4 - 8 = -4 = (2i)^2$, donc $z = 1 - i$ ou $z = 1 + i$.
@pause
Les solutions sont $1$, $1 - i$ et $1 + i$.
:::

::: methode 2 Le tableau de Horner
Pour diviser $P(z) = z^3 - 3z^2 + 4z - 2$ par $z - 1$, on écrit les coefficients sur la première ligne et la racine $1$ à gauche :
$$ \begin{array}{c|cccc} & 1 & -3 & 4 & -2 \\ 1 & & 1 & -2 & 2 \\ \hline & 1 & -2 & 2 & 0 \end{array} $$
@pause
- On descend le premier coefficient : $1$.
- On le multiplie par la racine et on l'ajoute au coefficient suivant : $1 \times 1 + (-3) = -2$.
- On recommence : $-2 \times 1 + 4 = 2$, puis $2 \times 1 + (-2) = 0$.
@pause
Le dernier nombre est le reste, nul car $1$ est racine. Les autres sont les coefficients de $Q$ : $Q(z) = z^2 - 2z + 2$.
:::

::: etape A1 Lire la racine réelle sur la courbe
Pour $x$ réel, on trace $y = x^3 - 3x^2 + 4x - 2$. La courbe coupe l'axe des abscisses une seule fois, en $x = 1$ : c'est la seule racine réelle. Les deux autres racines, $1 + i$ et $1 - i$, ne sont pas réelles et n'apparaissent pas sur la courbe.
@courbe
x: -0.5 ; 2.5
y: -5 ; 5
grille: oui
fonction: x^3 - 3x^2 + 4x - 2 | P(x)
point: 1 ; 0 | 1
@fin
@pause
Dans le plan complexe, les trois racines sont symétriques par rapport à l'axe réel :
@figure
repere: oui
point: A(1 ; 0) | 1
point: B(1 ; 1) | 1 + i
point: C(1 ; -1) | 1 - i
@fin
:::

::: propriete 2 Polynômes à coefficients réels
Soit $P$ un polynôme à coefficients **réels**.
- Si $z_0$ est racine de $P$, alors $\overline{z_0}$ est aussi racine de $P$.
- Si $P$ est de degré impair, il a au moins une racine réelle.
@pause
Justification du premier point : $P\left(\overline{z_0}\right) = \overline{P(z_0)} = \overline{0} = 0$, car les coefficients sont égaux à leurs conjugués.
:::

::: note Nombre de solutions
Une équation polynomiale de degré $n \ge 1$ a exactement $n$ solutions dans $\C$, distinctes ou non (une solution double compte deux fois).
:::

::: exemple 2 Chercher une racine imaginaire pure
Soit $P(z) = z^3 - (2 + i)z^2 + (2 + 2i)z - 2i$. Montrons que $P$ a une racine imaginaire pure $iy$, avec $y$ réel.
@pause
On calcule avec $(iy)^2 = -y^2$ et $(iy)^3 = -iy^3$ :
$$
P(iy) &= -iy^3 + (2 + i)y^2 + (2 + 2i)iy - 2i \\
&= \left(2y^2 - 2y\right) + i\left(-y^3 + y^2 + 2y - 2\right)
$$
@pause
$P(iy) = 0$ si et seulement si les deux parties sont nulles :
- $2y^2 - 2y = 0$ donne $y = 0$ ou $y = 1$ ;
- pour $y = 0$, la partie imaginaire vaut $-2 \neq 0$ ;
- pour $y = 1$, elle vaut $-1 + 1 + 2 - 2 = 0$.
@pause
Donc $i$ est racine. Par identification, $P(z) = (z - i)\left(z^2 - 2z + 2\right)$, et les solutions sont $i$, $1 - i$ et $1 + i$.
> prof: Faire vérifier le développement de (z − i)(z² − 2z + 2). Ici les coefficients ne sont pas réels : la racine i n'a pas son conjugué −i parmi les solutions.
:::

::: methode 3 Changer d'inconnue
Certaines équations de degré 4 se ramènent au second degré :
- **équation bicarrée** $az^4 + bz^2 + c = 0$ : on pose $u = z^2$ ;
- **équation symétrique** $az^4 + bz^3 + cz^2 + bz + a = 0$ : on divise par $z^2$ et on pose $u = z + \dfrac{1}{z}$, en utilisant $z^2 + \dfrac{1}{z^2} = u^2 - 2$.
:::

::: exemple 3 Une équation bicarrée
Résolvons $z^4 + 3z^2 - 4 = 0$. On pose $u = z^2$ : $u^2 + 3u - 4 = 0$.
@pause
$\Delta = 9 + 16 = 25$, donc $u = \dfrac{-3 - 5}{2} = -4$ ou $u = \dfrac{-3 + 5}{2} = 1$.
@pause
- $z^2 = 1$ donne $z = 1$ ou $z = -1$ ;
- $z^2 = -4$ donne $z = 2i$ ou $z = -2i$.
@pause
Les quatre solutions sont $1$, $-1$, $2i$ et $-2i$.
:::

::: conclusion À retenir
- Si $z_0$ est racine de $P$, on factorise $P(z) = (z - z_0)Q(z)$.
- On trouve $Q$ par identification, par Horner ou par division.
- Pour une racine imaginaire pure $iy$, on annule la partie réelle et la partie imaginaire de $P(iy)$.
- Coefficients réels : les racines non réelles vont par paires conjuguées.
- Degré 4 : penser à $u = z^2$ ou à $u = z + \dfrac{1}{z}$.
:::

::: question 1 Avec une racine évidente
Soit $P(z) = z^3 + z^2 + 4$.
1. Vérifier que $-2$ est racine de $P$.
2. Factoriser $P(z)$ et résoudre $P(z) = 0$ dans $\C$.
:::

::: etape 1.1 Correction
1. $P(-2) = -8 + 4 + 4 = 0$.
@pause
2. Tableau de Horner avec les coefficients $1$, $1$, $0$, $4$ et la racine $-2$ :
$$ \begin{array}{c|cccc} & 1 & 1 & 0 & 4 \\ -2 & & -2 & 2 & -4 \\ \hline & 1 & -1 & 2 & 0 \end{array} $$
@pause
Donc $P(z) = (z + 2)\left(z^2 - z + 2\right)$.
@pause
Pour $z^2 - z + 2 = 0$ : $\Delta = 1 - 8 = -7 = \left(i\sqrt{7}\right)^2$.
@pause
Les solutions sont $-2$, $\dfrac{1}{2} - i\dfrac{\sqrt{7}}{2}$ et $\dfrac{1}{2} + i\dfrac{\sqrt{7}}{2}$.
> prof: Insister sur le coefficient nul de z : on l'écrit dans le tableau, sinon tout est décalé.
:::

::: conclusion 1
$P(z) = (z + 2)\left(z^2 - z + 2\right)$ et les solutions sont $-2$ et $\dfrac{1}{2} \pm i\dfrac{\sqrt{7}}{2}$.
:::

::: question 2 Une racine réelle à chercher
Soit $P(z) = z^3 - (3 + 2i)z^2 + (1 + 5i)z + 2 - 2i$.
1. Montrer que l'équation $P(z) = 0$ a une solution réelle et la déterminer.
2. Résoudre $P(z) = 0$ dans $\C$.
:::

::: etape 2.1 Correction
1. Pour $x$ réel, on sépare la partie réelle et la partie imaginaire :
$$ P(x) = \left(x^3 - 3x^2 + x + 2\right) + i\left(-2x^2 + 5x - 2\right) $$
@pause
La partie imaginaire est nulle si $2x^2 - 5x + 2 = 0$ : $\Delta = 25 - 16 = 9$, donc $x = 2$ ou $x = \dfrac{1}{2}$.
@pause
- Pour $x = 2$, la partie réelle vaut $8 - 12 + 2 + 2 = 0$ : **$2$ est racine**.
- Pour $x = \dfrac{1}{2}$, elle vaut $\dfrac{1}{8} - \dfrac{3}{4} + \dfrac{1}{2} + 2 = \dfrac{15}{8} \neq 0$.
@pause
2. Tableau de Horner avec la racine $2$ :
$$ \begin{array}{c|cccc} & 1 & -3 - 2i & 1 + 5i & 2 - 2i \\ 2 & & 2 & -2 - 4i & -2 + 2i \\ \hline & 1 & -1 - 2i & -1 + i & 0 \end{array} $$
@pause
Donc $P(z) = (z - 2)\left(z^2 - (1 + 2i)z - 1 + i\right)$.
@pause
$\Delta = (1 + 2i)^2 - 4(-1 + i) = 1 + 4i - 4 + 4 - 4i = 1$, donc $\delta = 1$ et
$$ z = \frac{1 + 2i - 1}{2} = i \qquad z = \frac{1 + 2i + 1}{2} = 1 + i $$
@pause
Les solutions sont $2$, $i$ et $1 + i$.
> prof: Ici les coefficients ne sont pas réels : i est solution mais −i ne l'est pas.
:::

::: conclusion 2
La solution réelle est $2$, et les solutions sont $2$, $i$ et $1 + i$.
:::

::: question 3 Une équation symétrique
Résoudre dans $\C$ l'équation $z^4 + z^3 + z + 1 = 0$ en posant $u = z + \dfrac{1}{z}$.
:::

::: etape 3.1 Correction
$0$ n'est pas solution, donc on peut diviser par $z^2$ :
$$ z^2 + z + \frac{1}{z} + \frac{1}{z^2} = 0 $$
@pause
Avec $u = z + \dfrac{1}{z}$ et $z^2 + \dfrac{1}{z^2} = u^2 - 2$ : $u^2 - 2 + u = 0$, soit $u^2 + u - 2 = 0$.
@pause
$\Delta = 9$, donc $u = 1$ ou $u = -2$.
@pause
- $z + \dfrac{1}{z} = 1$ donne $z^2 - z + 1 = 0$, d'où $z = \dfrac{1}{2} \pm i\dfrac{\sqrt{3}}{2}$.
- $z + \dfrac{1}{z} = -2$ donne $z^2 + 2z + 1 = 0$, soit $(z + 1)^2 = 0$, d'où $z = -1$ (solution double).
@pause
Les solutions sont $-1$, $\dfrac{1}{2} - i\dfrac{\sqrt{3}}{2}$ et $\dfrac{1}{2} + i\dfrac{\sqrt{3}}{2}$.
@pause
**Contrôle** : $z^4 + z^3 + z + 1 = z^3(z + 1) + (z + 1) = (z + 1)\left(z^3 + 1\right)$.
:::

::: conclusion 3
Les solutions sont $-1$ et $\dfrac{1}{2} \pm i\dfrac{\sqrt{3}}{2}$.
:::
