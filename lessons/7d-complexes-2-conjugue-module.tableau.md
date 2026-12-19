---
id: 7d-complexes-2
titre: Nombres complexes 2 · Conjugué et module
chapitre: Nombres complexes
niveau: 7e D (sciences de la nature)
---

::: rappel 1 Ce qu'on sait déjà
- Tout complexe s'écrit $z = a + ib$ avec $a = \mathrm{Re}(z)$ et $b = \mathrm{Im}(z)$ réels.
- $(a + ib)(a - ib) = a^2 + b^2$.
- $z = a + ib$ est l'affixe du point $M(a ; b)$ du plan muni du repère orthonormé direct $(O ; \vec{u}, \vec{v})$.
:::

::: definition 1 Le conjugué
Le **conjugué** de $z = a + ib$ (avec $a$ et $b$ réels) est le nombre
$$ \overline{z} = a - ib $$
@pause
On garde la partie réelle et on change le signe de la partie imaginaire.
@pause
Géométriquement, l'image de $\overline{z}$ est le **symétrique** de l'image de $z$ par rapport à l'axe des abscisses.
:::

::: exemple 1 Quelques conjugués
$$ \overline{2 + 5i} = 2 - 5i \qquad \overline{-3i} = 3i \qquad \overline{7} = 7 \qquad \overline{-1 - i} = -1 + i $$
:::

::: etape A1 Un point et son conjugué
M a pour affixe $z$ et N pour affixe $\overline{z}$. Déplacez M : où se trouve N ? Les distances OM et ON sont-elles égales ?
> prof: Tirer M au départ. N reste le symétrique de M par rapport à l'axe réel. Placer M sur l'axe réel : N et M se confondent, car un réel est égal à son conjugué. La mesure affichée est OM, égale à ON.
@animation
modele: libre
titre: Conjugué et symétrie
duree: 1
param: a ; -4 ; 4 ; 0.5 ; 3
param: b ; -3 ; 3 ; 0.5 ; 2
ligne: -4.5 ; 0 ; 4.5 ; 0
ligne: 0 ; -3.5 ; 0 ; 3.5
point: O ; 0 ; 0
point: M ; a ; b
point: N ; xm ; -ym
segment: M ; N
vecteur: O ; M
vecteur: O ; N
cercle: O ; sqrt(xm^2+ym^2)
mesure: om ; sqrt(xm^2+ym^2)
notation: |z|
courbe: non
@fin
:::

::: propriete 1 Conjugué, partie réelle et partie imaginaire
Pour tout complexe $z = a + ib$ :
$$
\overline{\overline{z}} &= z \\
z + \overline{z} &= 2a = 2\,\mathrm{Re}(z) \\
z - \overline{z} &= 2ib = 2i\,\mathrm{Im}(z) \\
z\,\overline{z} &= a^2 + b^2
$$
@pause
Le produit $z\,\overline{z}$ est toujours un **réel positif ou nul**.
:::

::: propriete 2 Reconnaître un réel ou un imaginaire pur
$$
z \text{ est réel} &\iff \overline{z} = z \\
z \text{ est imaginaire pur} &\iff \overline{z} = -z
$$
@pause
En effet, $z - \overline{z} = 2i\,\mathrm{Im}(z)$ est nul si et seulement si $\mathrm{Im}(z) = 0$, et $z + \overline{z} = 2\,\mathrm{Re}(z)$ est nul si et seulement si $\mathrm{Re}(z) = 0$.
:::

::: propriete 3 Conjugué et opérations
Pour tous complexes $z$ et $z'$, et tout entier naturel $n$ :
$$
\overline{z + z'} &= \overline{z} + \overline{z'} \\
\overline{z \times z'} &= \overline{z} \times \overline{z'} \\
\overline{z^n} &= \left(\overline{z}\right)^n \\
\overline{\left(\frac{z}{z'}\right)} &= \frac{\overline{z}}{\overline{z'}} \quad (z' \neq 0)
$$
@pause
Le conjugué « passe » à travers les sommes, les produits, les puissances et les quotients.
:::

::: methode 1 Montrer qu'un nombre est réel
Pour montrer que $Z$ est réel sans calculer sa forme algébrique, on calcule $\overline{Z}$ avec les propriétés et on montre que $\overline{Z} = Z$.
:::

::: exemple 2 Un nombre toujours réel
Soit $z$ un complexe. Montrons que $Z = z^2 + \overline{z}^2$ est réel.
@pause
$$ \overline{Z} = \overline{z^2} + \overline{\overline{z}^2} = \overline{z}^2 + z^2 = Z $$
@pause
Donc $Z$ est réel. On montre de même que $z^2 - \overline{z}^2$ est imaginaire pur, car son conjugué vaut $\overline{z}^2 - z^2$, c'est-à-dire son opposé.
:::

::: definition 2 Le module
Le **module** de $z = a + ib$ est le réel positif
$$ |z| = \sqrt{a^2 + b^2} = \sqrt{z\,\overline{z}} $$
@pause
Si $M$ est l'image de $z$, alors $|z| = OM$ : le module est la **distance** de l'origine au point $M$.
@pause
Pour un réel $x$, le module $|x| = \sqrt{x^2}$ est la valeur absolue : la notation est la même.
:::

::: exemple 3 Calculer des modules
$$
|3 - 4i| &= \sqrt{9 + 16} = 5 \\
|-2i| &= \sqrt{0 + 4} = 2 \\
|1 + i| &= \sqrt{1 + 1} = \sqrt{2}
$$
:::

::: propriete 4 Règles de calcul sur les modules
Pour tous complexes $z$ et $z'$, et tout entier naturel $n$ :
- $|z| = 0 \iff z = 0$ ;
- $|\overline{z}| = |z|$ et $|-z| = |z|$ ;
- $|z \times z'| = |z| \times |z'|$ et $|z^n| = |z|^n$ ;
- $\left|\dfrac{z}{z'}\right| = \dfrac{|z|}{|z'|}$ si $z' \neq 0$ ;
- $|z + z'| \le |z| + |z'|$ (**inégalité triangulaire**).
@pause
Attention : en général $|z + z'| \neq |z| + |z'|$. Par exemple $|1 + (-1)| = 0$ alors que $|1| + |-1| = 2$.
:::

::: exemple 4 Utiliser les règles au lieu de développer
$$ \left|(1 + i)^{10}\right| = |1 + i|^{10} = \left(\sqrt{2}\right)^{10} = 2^5 = 32 $$
@pause
$$ \left|\frac{3 + 4i}{1 - i}\right| = \frac{|3 + 4i|}{|1 - i|} = \frac{5}{\sqrt{2}} = \frac{5\sqrt{2}}{2} $$
:::

::: propriete 5 Distance entre deux points
Si $A$ et $B$ ont pour affixes $z_A$ et $z_B$, le vecteur $\overrightarrow{AB}$ a pour affixe $z_B - z_A$ et
$$ AB = |z_B - z_A| $$
@pause
Par exemple, pour $A(1 + 2i)$ et $B(4 - 2i)$ : $AB = |3 - 4i| = 5$.
:::

::: etape A2 L'inégalité triangulaire
A a pour affixe $z$ (fixe) et B pour affixe $z'$, de module 2, qui tourne autour de O. S a pour affixe $z + z'$. On mesure l'écart $|z| + |z'| - |z + z'|$. Quand devient-il nul ?
> prof: Au repère, z' a le même argument que z : O, A et S sont alignés dans le même sens, et l'écart s'annule. Partout ailleurs, il est strictement positif. Changer z en tirant A au départ.
@animation
modele: libre
titre: Inégalité triangulaire
variable: \theta ; 0 ; 360 ; Argument de z' ; °
param: a ; 1 ; 3 ; 0.5 ; 2
param: b ; 0 ; 3 ; 0.5 ; 2
point: O ; 0 ; 0
point: A ; a ; b
liaison: B ; O ; 2 ; pi*t/180
point: S ; xa+xb ; ya+yb
vecteur: O ; A
vecteur: O ; B
vecteur: O ; S
segment: A ; S
mesure: ecart ; sqrt(a^2+b^2)+2-sqrt(xs^2+ys^2)
notation: |z|+|z'|-|z+z'|
repere: 180*atan(b/a)/pi
@fin
:::

::: conclusion À retenir
- $\overline{a + ib} = a - ib$ : c'est le symétrique par rapport à l'axe réel.
- $z + \overline{z} = 2\,\mathrm{Re}(z)$, $z - \overline{z} = 2i\,\mathrm{Im}(z)$ et $z\,\overline{z} = |z|^2$.
- $z$ réel $\iff \overline{z} = z$ ; $z$ imaginaire pur $\iff \overline{z} = -z$.
- $|z| = \sqrt{a^2 + b^2} = OM$ et $AB = |z_B - z_A|$.
- Le module d'un produit ou d'un quotient est le produit ou le quotient des modules.
:::

::: question 1 Calculs de conjugués et de modules
Soient $z = 1 + 2i$ et $z' = 3 - i$.
1. Calculer $\overline{z}$, $\overline{z'}$ et $\overline{z\,z'}$. Vérifier que $\overline{z\,z'} = \overline{z}\;\overline{z'}$.
2. Calculer $|z|$, $|z'|$ et $|z\,z'|$.
:::

::: etape 1.1 Correction
1. $\overline{z} = 1 - 2i$ et $\overline{z'} = 3 + i$.
@pause
$z\,z' = (1 + 2i)(3 - i) = 3 - i + 6i - 2i^2 = 5 + 5i$, donc $\overline{z\,z'} = 5 - 5i$.
@pause
$\overline{z}\;\overline{z'} = (1 - 2i)(3 + i) = 3 + i - 6i - 2i^2 = 5 - 5i$. Les deux résultats sont égaux.
@pause
2. $|z| = \sqrt{1 + 4} = \sqrt{5}$ et $|z'| = \sqrt{9 + 1} = \sqrt{10}$.
@pause
$|z\,z'| = |5 + 5i| = \sqrt{50} = 5\sqrt{2}$, et on retrouve bien $\sqrt{5} \times \sqrt{10} = \sqrt{50}$.
:::

::: conclusion 1
$\overline{z\,z'} = \overline{z}\;\overline{z'} = 5 - 5i$, $|z| = \sqrt{5}$, $|z'| = \sqrt{10}$ et $|z\,z'| = 5\sqrt{2}$.
:::

::: question 2 Une équation avec le conjugué
Résoudre dans $\C$ l'équation $2z + i\,\overline{z} = 3$.
:::

::: etape 2.1 Correction
On pose $z = x + iy$ avec $x$ et $y$ réels, donc $\overline{z} = x - iy$.
$$
2z + i\,\overline{z} &= 2x + 2iy + ix - i^2 y \\
&= (2x + y) + i(x + 2y)
$$
@pause
L'équation équivaut au système
$$ \begin{cases} 2x + y = 3 \\ x + 2y = 0 \end{cases} $$
@pause
La deuxième équation donne $x = -2y$, puis $-4y + y = 3$, donc $y = -1$ et $x = 2$.
@pause
La solution est $z = 2 - i$.
**Vérification** : $2(2 - i) + i(2 + i) = 4 - 2i + 2i + i^2 = 3$.
> prof: On ne peut pas « isoler z » directement, car z et son conjugué sont deux inconnues liées : la forme algébrique est la bonne méthode ici.
:::

::: conclusion 2
L'unique solution est $z = 2 - i$.
:::

::: question 3 Réel ou imaginaire pur
Soit $z$ un complexe différent de $-1$ tel que $|z| = 1$. On pose $Z = \dfrac{z - 1}{z + 1}$.
1. Montrer que $\overline{z} = \dfrac{1}{z}$.
2. En déduire que $Z$ est imaginaire pur.
:::

::: etape 3.1 Correction
1. $z\,\overline{z} = |z|^2 = 1$. Comme $z \neq 0$, on obtient $\overline{z} = \dfrac{1}{z}$.
@pause
2. On calcule le conjugué de $Z$ :
$$
\overline{Z} &= \frac{\overline{z} - 1}{\overline{z} + 1} = \frac{\frac{1}{z} - 1}{\frac{1}{z} + 1} \\
&= \frac{1 - z}{1 + z} = -\frac{z - 1}{z + 1} = -Z
$$
@pause
On a multiplié en haut et en bas par $z$. Comme $\overline{Z} = -Z$, le nombre $Z$ est imaginaire pur.
:::

::: conclusion 3
$\overline{Z} = -Z$, donc $Z$ est imaginaire pur.
:::

::: question 4 Ensembles de points
Déterminer l'ensemble des points $M$ d'affixe $z$ tels que :
1. $|z - 2i| = 3$ ;
2. $|z - 1| = |z + i|$.
:::

::: etape 4.1 Correction
1. Soit $A$ le point d'affixe $2i$. Alors $|z - 2i| = AM$, donc la condition s'écrit $AM = 3$.
@pause
L'ensemble cherché est le **cercle de centre $A(2i)$ et de rayon 3**.
@pause
2. Soient $B(1)$ et $C(-i)$. Comme $z + i = z - (-i)$, la condition s'écrit $BM = CM$.
@pause
L'ensemble cherché est la **médiatrice du segment $[BC]$**.
@pause
Vérifions avec $z = x + iy$ : $(x - 1)^2 + y^2 = x^2 + (y + 1)^2$, soit $-2x + 1 = 2y + 1$. C'est la droite d'équation $y = -x$.
@figure
repere: oui
point: A(0 ; 2) | A(2i)
cercle: c de centre A rayon 3
point: B(1 ; 0) | B(1)
point: C(0 ; -1) | C(-i)
segment: [BC]
mediatrice: m de [BC] | 3
@fin
:::

::: conclusion 4
1. Le cercle de centre $A(2i)$ et de rayon 3.
2. La médiatrice de $[BC]$, droite d'équation $y = -x$.
:::
