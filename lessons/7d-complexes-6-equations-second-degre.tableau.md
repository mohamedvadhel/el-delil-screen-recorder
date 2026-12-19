---
id: 7d-complexes-6
titre: Nombres complexes 6 · Équations du premier et du second degré
chapitre: Nombres complexes
niveau: 7e D (sciences de la nature)
---

::: propriete 1 Équations du premier degré
Soient $a$ et $b$ deux complexes avec $a \neq 0$. L'équation $az + b = 0$ a une unique solution dans $\C$ :
$$ z = -\frac{b}{a} $$
@pause
On résout comme dans $\R$, puis on écrit le résultat sous forme algébrique.
:::

::: exemple 1 Une équation du premier degré
Résolvons $(1 + i)z = 3 - i$.
$$
z &= \frac{3 - i}{1 + i} = \frac{(3 - i)(1 - i)}{(1 + i)(1 - i)} \\
&= \frac{3 - 3i - i + i^2}{2} = \frac{2 - 4i}{2} = 1 - 2i
$$
@pause
Si l'équation contient aussi $\overline{z}$, on pose $z = x + iy$ et on se ramène à un système réel (voir le cours 2).
:::

::: propriete 2 Racines carrées d'un réel négatif
Pour un réel $a > 0$, l'équation $z^2 = -a$ a deux solutions dans $\C$ :
$$ z = i\sqrt{a} \quad \text{et} \quad z = -i\sqrt{a} $$
@pause
En effet $\left(\pm i\sqrt{a}\right)^2 = i^2 a = -a$. Par exemple, $z^2 = -9$ a pour solutions $3i$ et $-3i$.
:::

::: propriete 3 Équation du second degré à coefficients réels
Soit l'équation $az^2 + bz + c = 0$ avec $a$, $b$, $c$ **réels** et $a \neq 0$, de discriminant $\Delta = b^2 - 4ac$.
- Si $\Delta > 0$ : deux solutions réelles $z_1 = \dfrac{-b - \sqrt{\Delta}}{2a}$ et $z_2 = \dfrac{-b + \sqrt{\Delta}}{2a}$.
- Si $\Delta = 0$ : une solution double $z_0 = -\dfrac{b}{2a}$.
- Si $\Delta < 0$ : deux solutions complexes **conjuguées**
$$ z_1 = \frac{-b - i\sqrt{-\Delta}}{2a} \qquad z_2 = \frac{-b + i\sqrt{-\Delta}}{2a} $$
@pause
Dans tous les cas, $az^2 + bz + c = a(z - z_1)(z - z_2)$, avec $z_1 + z_2 = -\dfrac{b}{a}$ et $z_1 z_2 = \dfrac{c}{a}$.
:::

::: exemple 2 Discriminant négatif
Résolvons $z^2 - 2z + 5 = 0$.
@pause
$\Delta = 4 - 20 = -16 = (4i)^2$.
@pause
$$ z_1 = \frac{2 - 4i}{2} = 1 - 2i \qquad z_2 = \frac{2 + 4i}{2} = 1 + 2i $$
@pause
**Vérification** : $z_1 + z_2 = 2$ et $z_1 z_2 = 1 + 4 = 5$, comme prévu.
:::

::: etape A1 Où sont les racines de z² + bz + c ?
On fait augmenter $c$ de $-2$ à $4$, avec $b$ fixé. Les points R et S sont les images des deux solutions de $z^2 + bz + c = 0$. La mesure est le discriminant $\Delta = b^2 - 4c$.
> prof: Avec b = 2, tant que Δ > 0 les racines sont sur l'axe réel et se rapprochent. Au repère (c = 1, Δ = 0), elles se rejoignent en −1. Ensuite, elles quittent l'axe réel et restent symétriques par rapport à lui : elles sont conjuguées. Changer b au départ.
@animation
modele: libre
titre: Racines d'un trinôme
variable: c ; -2 ; 4 ; Coefficient c
param: b ; -3 ; 3 ; 0.5 ; 2
ligne: -4 ; 0 ; 4 ; 0
ligne: 0 ; -2.5 ; 0 ; 2.5
legende: Re ; 3.7 ; 0.25
legende: Im ; 0.25 ; 2.3
relation: c ; t
relation: delta ; b^2-4*c
relation: re ; sqrt((abs(delta)+delta)/2)/2
relation: im ; sqrt((abs(delta)-delta)/2)/2
point: R ; -b/2+re ; im
point: S ; -b/2-re ; -im
trace: R
mesure: disc ; delta
notation: \Delta = b^2-4c
repere: b^2/4
@fin
:::

::: methode 1 Racines carrées d'un complexe
Pour trouver les complexes $\delta = x + iy$ tels que $\delta^2 = Z$, avec $Z = A + iB$ :
1. On écrit $\delta^2 = x^2 - y^2 + 2ixy$ et on identifie : $x^2 - y^2 = A$ et $2xy = B$.
2. On ajoute l'égalité des modules : $|\delta|^2 = |Z|$, soit $x^2 + y^2 = \sqrt{A^2 + B^2}$.
3. On trouve $x^2$ et $y^2$ en ajoutant et en soustrayant les deux équations, puis le **signe de $xy$** (celui de $B$) dit comment associer $x$ et $y$.
@pause
Un complexe non nul a toujours **deux racines carrées opposées**.
:::

::: exemple 3 Racines carrées de −8 + 6i
On cherche $\delta = x + iy$ tel que $\delta^2 = -8 + 6i$. On a $|-8 + 6i| = \sqrt{64 + 36} = 10$.
$$ \begin{cases} x^2 - y^2 = -8 \\ x^2 + y^2 = 10 \\ 2xy = 6 \end{cases} $$
@pause
En ajoutant les deux premières : $2x^2 = 2$, donc $x^2 = 1$. En les soustrayant : $2y^2 = 18$, donc $y^2 = 9$.
@pause
Comme $xy = 3 > 0$, $x$ et $y$ ont le même signe : $\delta = 1 + 3i$ ou $\delta = -1 - 3i$.
@pause
**Vérification** : $(1 + 3i)^2 = 1 + 6i + 9i^2 = -8 + 6i$.
:::

::: propriete 4 Équation du second degré à coefficients complexes
Soit $az^2 + bz + c = 0$ avec $a$, $b$, $c$ **complexes** et $a \neq 0$. On calcule $\Delta = b^2 - 4ac$.
- Si $\Delta \neq 0$ et si $\delta$ est une racine carrée de $\Delta$, les deux solutions sont
$$ z_1 = \frac{-b - \delta}{2a} \qquad z_2 = \frac{-b + \delta}{2a} $$
- Si $\Delta = 0$, il y a une solution double $z_0 = -\dfrac{b}{2a}$.
@pause
Les relations $z_1 + z_2 = -\dfrac{b}{a}$ et $z_1 z_2 = \dfrac{c}{a}$ restent vraies. En revanche, les solutions ne sont plus forcément conjuguées.
:::

::: exemple 4 Une équation à coefficients complexes
Résolvons $z^2 - (1 + 3i)z - 4 + 3i = 0$.
@pause
$$
\Delta &= (1 + 3i)^2 - 4(-4 + 3i) \\
&= 1 + 6i - 9 + 16 - 12i = 8 - 6i
$$
@pause
Racines carrées de $8 - 6i$ : $|8 - 6i| = 10$, donc $x^2 - y^2 = 8$, $x^2 + y^2 = 10$ et $2xy = -6$. On trouve $x^2 = 9$, $y^2 = 1$ et $xy < 0$ : $\delta = 3 - i$ convient.
@pause
$$
z_1 &= \frac{1 + 3i - (3 - i)}{2} = \frac{-2 + 4i}{2} = -1 + 2i \\
z_2 &= \frac{1 + 3i + (3 - i)}{2} = \frac{4 + 2i}{2} = 2 + i
$$
:::

::: propriete 5 Deux nombres de somme et de produit donnés
Deux complexes $u$ et $v$ ont pour somme $S$ et pour produit $P$ si et seulement si ce sont les solutions de l'équation
$$ z^2 - Sz + P = 0 $$
@pause
En effet $(z - u)(z - v) = z^2 - (u + v)z + uv$.
:::

::: conclusion À retenir
- Coefficients réels et $\Delta < 0$ : solutions $\dfrac{-b \pm i\sqrt{-\Delta}}{2a}$, conjuguées.
- Coefficients complexes : on cherche $\delta$ tel que $\delta^2 = \Delta$ avec le système $x^2 - y^2$, $x^2 + y^2$, $2xy$.
- Solutions : $\dfrac{-b \pm \delta}{2a}$, de somme $-\dfrac{b}{a}$ et de produit $\dfrac{c}{a}$.
- Deux nombres de somme $S$ et de produit $P$ sont les solutions de $z^2 - Sz + P = 0$.
:::

::: question 1 Coefficients réels
Résoudre dans $\C$ :
1. $z^2 + 4 = 0$ ;
2. $z^2 + z + 1 = 0$ ;
3. $2z^2 - 6z + 5 = 0$.
:::

::: etape 1.1 Correction
1. $z^2 = -4$, donc $z = 2i$ ou $z = -2i$.
@pause
2. $\Delta = 1 - 4 = -3 = \left(i\sqrt{3}\right)^2$. Les solutions sont $z = -\dfrac{1}{2} - i\dfrac{\sqrt{3}}{2}$ et $z = -\dfrac{1}{2} + i\dfrac{\sqrt{3}}{2}$.
@pause
3. $\Delta = 36 - 40 = -4 = (2i)^2$. Les solutions sont $z = \dfrac{6 - 2i}{4} = \dfrac{3}{2} - \dfrac{1}{2}i$ et $z = \dfrac{3}{2} + \dfrac{1}{2}i$.
:::

::: conclusion 1
1. $2i$ et $-2i$.
2. $-\dfrac{1}{2} \pm i\dfrac{\sqrt{3}}{2}$.
3. $\dfrac{3}{2} \pm \dfrac{1}{2}i$.
:::

::: question 2 Racines carrées
Déterminer les racines carrées de $-3 - 4i$ puis celles de $8i$.
:::

::: etape 2.1 Correction
Pour $-3 - 4i$ : $|-3 - 4i| = 5$, donc $x^2 - y^2 = -3$, $x^2 + y^2 = 5$ et $2xy = -4$.
@pause
$x^2 = 1$, $y^2 = 4$ et $xy < 0$ : les racines carrées sont $1 - 2i$ et $-1 + 2i$.
@pause
Pour $8i$ : $|8i| = 8$, donc $x^2 - y^2 = 0$, $x^2 + y^2 = 8$ et $2xy = 8$.
@pause
$x^2 = y^2 = 4$ et $xy > 0$ : les racines carrées sont $2 + 2i$ et $-2 - 2i$.
> prof: Variante pour 8i : 8i = 8 e^{iπ/2}, donc √8 e^{iπ/4} = 2√2 (√2/2 + i√2/2) = 2 + 2i.
:::

::: conclusion 2
Les racines carrées de $-3 - 4i$ sont $\pm(1 - 2i)$ et celles de $8i$ sont $\pm(2 + 2i)$.
:::

::: question 3 Coefficients complexes
Résoudre dans $\C$ l'équation $z^2 - (2 + 4i)z - 3 + 2i = 0$.
:::

::: etape 3.1 Correction
$$
\Delta &= (2 + 4i)^2 - 4(-3 + 2i) \\
&= 4 + 16i - 16 + 12 - 8i = 8i
$$
@pause
D'après l'exercice 2, $\delta = 2 + 2i$ vérifie $\delta^2 = 8i$.
@pause
$$
z_1 &= \frac{2 + 4i - (2 + 2i)}{2} = \frac{2i}{2} = i \\
z_2 &= \frac{2 + 4i + (2 + 2i)}{2} = \frac{4 + 6i}{2} = 2 + 3i
$$
@pause
**Vérification** : $z_1 + z_2 = 2 + 4i$ et $z_1 z_2 = i(2 + 3i) = -3 + 2i$.
:::

::: conclusion 3
Les solutions sont $i$ et $2 + 3i$.
:::

::: question 4 Somme et produit
Déterminer deux complexes $u$ et $v$ tels que $u + v = 3$ et $uv = 3$.
:::

::: etape 4.1 Correction
$u$ et $v$ sont les solutions de $z^2 - 3z + 3 = 0$.
@pause
$\Delta = 9 - 12 = -3 = \left(i\sqrt{3}\right)^2$, donc
$$ u = \frac{3}{2} - i\frac{\sqrt{3}}{2} \qquad v = \frac{3}{2} + i\frac{\sqrt{3}}{2} $$
(ou l'inverse).
:::

::: conclusion 4
$u = \dfrac{3}{2} - i\dfrac{\sqrt{3}}{2}$ et $v = \dfrac{3}{2} + i\dfrac{\sqrt{3}}{2}$.
:::
