---
id: 7d-complexes-5
titre: Nombres complexes 5 · Interprétation géométrique
chapitre: Nombres complexes
niveau: 7e D (sciences de la nature)
---

::: rappel 1 Le plan complexe
Le plan est muni d'un repère orthonormé direct $(O ; \vec{u}, \vec{v})$. Les points $A$, $B$, $C$, $D$ ont pour affixes $z_A$, $z_B$, $z_C$, $z_D$.
- Le vecteur $\overrightarrow{AB}$ a pour affixe $z_B - z_A$.
- $AB = |z_B - z_A|$.
- Pour $z \neq 0$ d'image $M$, $\arg z$ est une mesure de $\left(\vec{u}, \overrightarrow{OM}\right)$.
:::

::: propriete 1 Milieu et barycentre
- Le milieu $I$ de $[AB]$ a pour affixe $z_I = \dfrac{z_A + z_B}{2}$.
- Le centre de gravité $G$ du triangle $ABC$ a pour affixe $z_G = \dfrac{z_A + z_B + z_C}{3}$.
- Plus généralement, le barycentre de $(A, \alpha)$ et $(B, \beta)$, avec $\alpha + \beta \neq 0$, a pour affixe $\dfrac{\alpha z_A + \beta z_B}{\alpha + \beta}$.
:::

::: propriete 2 Vecteurs égaux et parallélogramme
$$ \overrightarrow{AB} = \overrightarrow{DC} \iff z_B - z_A = z_C - z_D $$
@pause
Ainsi $ABCD$ est un parallélogramme si et seulement si $z_B - z_A = z_C - z_D$, ou encore si $[AC]$ et $[BD]$ ont le même milieu : $z_A + z_C = z_B + z_D$.
:::

::: propriete 3 Angle d'un vecteur avec l'axe réel
Si $A \neq B$ :
$$ \left(\vec{u}, \overrightarrow{AB}\right) = \arg\left(z_B - z_A\right) \;[2\pi] $$
:::

::: propriete 4 Angle de deux vecteurs
Si $A$, $B$, $C$ sont trois points distincts :
$$ \left(\overrightarrow{AB}, \overrightarrow{AC}\right) = \arg\left(\frac{z_C - z_A}{z_B - z_A}\right) \;[2\pi] $$
@pause
et
$$ \left|\frac{z_C - z_A}{z_B - z_A}\right| = \frac{AC}{AB} $$
@pause
Plus généralement, pour $A \neq B$ et $C \neq D$ : $\left(\overrightarrow{AB}, \overrightarrow{CD}\right) = \arg\left(\dfrac{z_D - z_C}{z_B - z_A}\right) \;[2\pi]$.
> prof: Justification : (AB, AC) = (AB, u) + (u, AC) = −arg(z_B − z_A) + arg(z_C − z_A), puis la règle de l'argument d'un quotient.
:::

::: propriete 5 Alignement et orthogonalité
Pour $A$, $B$, $C$ distincts, on pose $q = \dfrac{z_C - z_A}{z_B - z_A}$.
- $A$, $B$, $C$ sont **alignés** $\iff (\overrightarrow{AB}, \overrightarrow{AC}) \equiv 0 \;[\pi] \iff q$ est **réel**.
- $(AB) \perp (AC) \iff (\overrightarrow{AB}, \overrightarrow{AC}) \equiv \dfrac{\pi}{2} \;[\pi] \iff q$ est **imaginaire pur**.
:::

::: etape A1 Le quotient devient réel quand les points s'alignent
A et B sont fixes. C se déplace horizontalement. On mesure la partie imaginaire de $q = \dfrac{z_C - z_A}{z_B - z_A}$. Quand s'annule-t-elle ?
> prof: Au départ, A vaut 0 et B vaut 2 + i ; C part de −3 + 2i. Au repère, C vaut 4 + 2i et se trouve sur la droite (AB) : la mesure est nulle. Avant, elle est positive (C au-dessus de la droite) ; après, négative. Tirer B au départ pour changer la droite.
@animation
modele: libre
titre: Alignement et quotient réel
variable: x_C ; -3 ; 7 ; Abscisse de C
param: c ; 1 ; 3 ; 0.5 ; 2
param: d ; 1 ; 2 ; 0.5 ; 1
point: A ; 0 ; 0
point: B ; c ; d
point: C ; t ; 2
ligne: -3.5 ; 2 ; 5.5 ; 2
ligne: -c ; -d ; 3*c ; 3*d
segment: A ; C
vecteur: A ; B
mesure: imq ; ((yc-ya)*(xb-xa)-(xc-xa)*(yb-ya))/((xb-xa)^2+(yb-ya)^2)
notation: \mathrm{Im}\frac{z_C-z_A}{z_B-z_A}
repere: 2*c/d
@fin
:::

::: methode 1 Reconnaître un triangle grâce au quotient q
Pour un triangle $ABC$, on calcule $q = \dfrac{z_C - z_A}{z_B - z_A}$, puis on lit :
- $|q| = 1$ : $AC = AB$, le triangle est **isocèle en $A$** ;
- $q$ imaginaire pur : le triangle est **rectangle en $A$** ;
- $q = i$ ou $q = -i$ : le triangle est **rectangle isocèle en $A$** ;
- $q = e^{i\frac{\pi}{3}}$ ou $q = e^{-i\frac{\pi}{3}}$ : le triangle est **équilatéral**.
:::

::: exemple 1 Un triangle rectangle isocèle
Soient $A(1 + i)$, $B(3 + 2i)$ et $C(3i)$.
$$
q &= \frac{z_C - z_A}{z_B - z_A} = \frac{3i - 1 - i}{3 + 2i - 1 - i} = \frac{-1 + 2i}{2 + i} \\
&= \frac{(-1 + 2i)(2 - i)}{(2 + i)(2 - i)} = \frac{-2 + i + 4i - 2i^2}{5} = \frac{5i}{5} = i
$$
@pause
Donc $AC = AB$ et $\left(\overrightarrow{AB}, \overrightarrow{AC}\right) = \dfrac{\pi}{2}$ : le triangle $ABC$ est **rectangle isocèle en $A$**.
@figure
repere: oui
point: A(1 ; 1)
point: B(3 ; 2)
point: C(0 ; 3)
polygone: A B C
angle: B A C | droit
codage: [AB] [AC]
@fin
:::

::: propriete 6 Ensembles de points usuels
Soient $A$ et $B$ deux points distincts, $r > 0$ et $\theta$ un réel. Pour $M$ d'affixe $z$ :
- $|z - z_A| = r$ : $AM = r$, **cercle** de centre $A$ et de rayon $r$ ;
- $|z - z_A| = |z - z_B|$ : $AM = BM$, **médiatrice** de $[AB]$ ;
- $\arg(z - z_A) = \theta \;[2\pi]$ : **demi-droite** d'origine $A$ (privée de $A$) qui fait l'angle $\theta$ avec $\vec{u}$ ;
- $\dfrac{z - z_A}{z - z_B}$ réel (avec $M \neq B$) : **droite** $(AB)$ privée de $B$ ;
- $\dfrac{z - z_A}{z - z_B}$ imaginaire pur (avec $M \neq B$) : **cercle de diamètre $[AB]$** privé de $B$.
@pause
Pour chaque condition, on cherche à la traduire en **distance** (avec un module) ou en **angle** (avec un argument).
:::

::: exemple 2 Une condition avec un quotient
Ensemble des points $M(z)$, $z \neq -1$, tels que $\left|\dfrac{z - i}{z + 1}\right| = 1$.
@pause
Avec $A(i)$ et $B(-1)$, la condition s'écrit $\dfrac{AM}{BM} = 1$, soit $AM = BM$.
@pause
C'est la **médiatrice de $[AB]$**. Elle passe par $O$, car $OA = OB = 1$, et elle est perpendiculaire à $(AB)$ : c'est la droite d'équation $y = -x$.
:::

::: conclusion À retenir
- Distance : $AB = |z_B - z_A|$. Milieu : $\dfrac{z_A + z_B}{2}$.
- Angle : $\left(\overrightarrow{AB}, \overrightarrow{AC}\right) = \arg\dfrac{z_C - z_A}{z_B - z_A}$.
- Quotient réel : points alignés. Quotient imaginaire pur : droites perpendiculaires.
- Un module se lit comme une distance, un argument comme un angle.
:::

::: question 1 Points alignés
Les points $A(1)$, $B(2 + i)$ et $C(4 + 3i)$ sont-ils alignés ?
:::

::: etape 1.1 Correction
$$ q = \frac{z_C - z_A}{z_B - z_A} = \frac{3 + 3i}{1 + i} = \frac{3(1 + i)}{1 + i} = 3 $$
@pause
$q$ est réel, donc $A$, $B$ et $C$ sont alignés. De plus $q > 0$ et $AC = 3AB$ : $\overrightarrow{AC} = 3\overrightarrow{AB}$.
:::

::: conclusion 1
$A$, $B$ et $C$ sont alignés, avec $\overrightarrow{AC} = 3\overrightarrow{AB}$.
:::

::: question 2 Construire un parallélogramme
Soient $A(1 + i)$, $B(4 + 2i)$ et $C(5 + 5i)$. Déterminer l'affixe du point $D$ tel que $ABCD$ soit un parallélogramme, puis celle de son centre $I$.
:::

::: etape 2.1 Correction
$ABCD$ est un parallélogramme si et seulement si $z_B - z_A = z_C - z_D$, donc
$$ z_D = z_A + z_C - z_B = 1 + i + 5 + 5i - 4 - 2i = 2 + 4i $$
@pause
Le centre $I$ est le milieu de $[AC]$ :
$$ z_I = \frac{z_A + z_C}{2} = \frac{6 + 6i}{2} = 3 + 3i $$
:::

::: conclusion 2
$z_D = 2 + 4i$ et $z_I = 3 + 3i$.
:::

::: question 3 Nature d'un triangle
Soient $A(2)$, $B(4 + 2i)$ et $C(4i)$.
1. Calculer $AB$, $AC$ et $BC$.
2. Calculer $q = \dfrac{z_C - z_A}{z_B - z_A}$. En déduire la nature du triangle $ABC$.
:::

::: etape 3.1 Correction
1. $AB = |2 + 2i| = 2\sqrt{2}$, $AC = |-2 + 4i| = \sqrt{20} = 2\sqrt{5}$ et $BC = |-4 + 2i| = 2\sqrt{5}$.
@pause
2.
$$
q &= \frac{-2 + 4i}{2 + 2i} = \frac{-1 + 2i}{1 + i} = \frac{(-1 + 2i)(1 - i)}{2} \\
&= \frac{-1 + i + 2i - 2i^2}{2} = \frac{1 + 3i}{2}
$$
@pause
$q$ n'est ni réel ni imaginaire pur : le triangle n'est pas rectangle en $A$. Mais $AC = BC = 2\sqrt{5}$ : le triangle est **isocèle en $C$**.
> prof: Montrer que le quotient en A ne dit pas tout : la propriété d'être isocèle se lit au sommet C. On peut le vérifier avec (z_B − z_C)/(z_A − z_C).
:::

::: conclusion 3
Le triangle $ABC$ est isocèle en $C$.
:::

::: question 4 Ensembles de points
Déterminer l'ensemble des points $M$ d'affixe $z$ tels que :
1. $|z - 2 + i| = 2$ ;
2. $|\overline{z} - 3i| = |z - 1|$.
:::

::: etape 4.1 Correction
1. $z - 2 + i = z - (2 - i)$. Avec $\Omega(2 - i)$, la condition s'écrit $\Omega M = 2$ : c'est le **cercle de centre $\Omega(2 - i)$ et de rayon 2**.
@pause
2. Comme $\overline{z + 3i} = \overline{z} - 3i$, et qu'un nombre et son conjugué ont le même module : $|\overline{z} - 3i| = \left|\overline{z + 3i}\right| = |z + 3i|$.
@pause
Avec $A(-3i)$ et $B(1)$, la condition s'écrit $AM = BM$ : c'est la **médiatrice de $[AB]$**.
:::

::: conclusion 4
1. Le cercle de centre $\Omega(2 - i)$ et de rayon 2.
2. La médiatrice du segment d'extrémités $A(-3i)$ et $B(1)$.
:::
