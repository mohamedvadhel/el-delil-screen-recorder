---
id: 7d-complexes-8
titre: Nombres complexes 8 · Complexes et configurations
chapitre: Nombres complexes
niveau: 7e D (sciences de la nature)
---

::: rappel 1 Les outils du cours 5
Pour $A$, $B$, $C$ distincts d'affixes $z_A$, $z_B$, $z_C$, on pose $q = \dfrac{z_C - z_A}{z_B - z_A}$.
$$
|q| &= \frac{AC}{AB} \\
\arg q &= \left(\overrightarrow{AB}, \overrightarrow{AC}\right) \;[2\pi]
$$
@pause
Le module donne un **rapport de longueurs**, l'argument donne un **angle**.
:::

::: methode 1 Déterminer la nature d'un triangle
On calcule $q = \dfrac{z_C - z_A}{z_B - z_A}$ sous forme algébrique ou exponentielle, puis on conclut :
- $q$ réel : $A$, $B$, $C$ alignés (pas de triangle) ;
- $|q| = 1$ : triangle **isocèle en $A$** ;
- $q$ imaginaire pur : triangle **rectangle en $A$** ;
- $q = \pm i$ : triangle **rectangle isocèle en $A$** ;
- $q = e^{\pm i\frac{\pi}{3}}$ : triangle **équilatéral**.
@pause
Si $q$ ne donne rien de particulier, on compare les trois longueurs $AB$, $AC$ et $BC$ : le triangle peut être isocèle en un autre sommet.
:::

::: exemple 1 Un triangle équilatéral
Soient $A(0)$, $B(2)$ et $C\left(1 + i\sqrt{3}\right)$.
$$ q = \frac{z_C - z_A}{z_B - z_A} = \frac{1 + i\sqrt{3}}{2} = \frac{1}{2} + i\frac{\sqrt{3}}{2} = e^{i\frac{\pi}{3}} $$
@pause
Donc $AC = AB$ et $\left(\overrightarrow{AB}, \overrightarrow{AC}\right) = \dfrac{\pi}{3}$ : le triangle $ABC$ est **équilatéral**.
:::

::: etape A1 Quand le triangle devient-il équilatéral ?
On fait tourner C autour de A : $z_C - z_A = e^{i\theta}(z_B - z_A)$, donc $AC = AB$ en permanence. L'angle $\theta$ augmente de $0$ à $\pi$. On mesure $BC$.
> prof: Le triangle est toujours isocèle en A. Au repère, θ = π/3 : BC = AB, le triangle est équilatéral. Avancer jusqu'à θ = 90° (π/2) pour le triangle rectangle isocèle : BC = AB √2. Changer AB avec le curseur.
@animation
modele: libre
titre: Triangle isocèle qui tourne
variable: \theta ; 10 ; 180 ; Angle BAC ; °
param: l ; 1 ; 4 ; 0.5 ; 3
notation: l ; AB
point: A ; 0 ; 0
point: B ; l ; 0
liaison: C ; A ; l ; pi*t/180
segment: A ; B
segment: A ; C
segment: B ; C
mesure: bc ; sqrt((xc-xb)^2+(yc-yb)^2)
notation: BC
repere: 60
@fin
:::

::: methode 2 Déterminer la nature d'un quadrilatère
Pour un quadrilatère $ABCD$ :
1. **Parallélogramme** : $z_B - z_A = z_C - z_D$ (ou les diagonales ont le même milieu).
2. **Rectangle** : parallélogramme dont les diagonales ont la même longueur, $|z_C - z_A| = |z_D - z_B|$.
3. **Losange** : parallélogramme dont les diagonales sont perpendiculaires, $\dfrac{z_D - z_B}{z_C - z_A}$ imaginaire pur.
4. **Carré** : rectangle et losange à la fois, ou parallélogramme avec $\dfrac{z_D - z_A}{z_B - z_A} = \pm i$.
:::

::: exemple 2 Un carré
Soient $A(1)$, $B(3 + i)$, $C(2 + 3i)$ et $D(2i)$.
@pause
$z_B - z_A = 2 + i$ et $z_C - z_D = 2 + i$ : $ABCD$ est un parallélogramme.
@pause
$$ \frac{z_D - z_A}{z_B - z_A} = \frac{-1 + 2i}{2 + i} = \frac{(-1 + 2i)(2 - i)}{5} = \frac{5i}{5} = i $$
@pause
Donc $AD = AB$ et $(AB) \perp (AD)$ : $ABCD$ est un **carré**.
@figure
repere: oui
point: A(1 ; 0)
point: B(3 ; 1)
point: C(2 ; 3)
point: D(0 ; 2)
polygone: A B C D
angle: B A D | droit
codage: [AB] [BC] [CD] [DA]
@fin
:::

::: methode 3 Montrer que des points sont sur un même cercle
Pour montrer que $A$, $B$, $C$, $D$ sont **cocycliques**, on cherche un point $\Omega$ d'affixe $\omega$ tel que
$$ |z_A - \omega| = |z_B - \omega| = |z_C - \omega| = |z_D - \omega| $$
@pause
Le cercle a alors pour centre $\Omega$ et pour rayon cette distance commune. Souvent, $\Omega$ est le milieu d'un segment, ou un point donné par l'énoncé.
:::

::: exemple 3 Quatre points sur un cercle
Soient $A(3)$, $B(1 + 2i)$, $C(-1)$ et $D(1 - 2i)$. Prenons $\Omega(1)$, milieu de $[AC]$.
$$
|z_A - 1| &= |2| = 2 \\
|z_B - 1| &= |2i| = 2 \\
|z_C - 1| &= |-2| = 2 \\
|z_D - 1| &= |-2i| = 2
$$
@pause
Les quatre points sont sur le cercle de centre $\Omega(1)$ et de rayon $2$.
:::

::: methode 4 Construire un point par rotation
Faire tourner $M(z)$ autour de $\Omega(\omega)$ d'un angle $\theta$ donne le point $M'(z')$ tel que
$$ z' - \omega = e^{i\theta}\,(z - \omega) $$
@pause
En effet $\Omega M' = \Omega M$ (le module de $e^{i\theta}$ vaut 1) et $\left(\overrightarrow{\Omega M}, \overrightarrow{\Omega M'}\right) = \theta$.
@pause
On s'en sert pour construire un carré (angle $\dfrac{\pi}{2}$, multiplication par $i$) ou un triangle équilatéral (angle $\dfrac{\pi}{3}$).
> prof: Cette écriture prolonge le quart de tour (multiplication par i) vu au cours 4. Le programme de la série D ne détaille pas les transformations : on l'utilise ici seulement comme outil de construction.
:::

::: etape A2 Tourner autour d'un point
Le point A tourne autour de O. L'affixe de son image est $e^{i\theta}z_A$ : la distance au centre ne change pas.
> prof: Au départ, déplacer A. La courbe donne l'ordonnée de l'image selon l'angle. Faire calculer l'image de 2 + i pour θ = π/2 : i(2 + i) = −1 + 2i.
@animation
modele: rotation | x=2 ; y=1
@fin
:::

::: exemple 4 Le pentagone régulier
Les sommets d'un pentagone régulier inscrit dans le cercle de centre $O$ et de rayon $1$, avec un sommet en $1$, s'obtiennent par des rotations successives d'angle $\dfrac{2\pi}{5}$ :
$$ z_k = e^{i\frac{2k\pi}{5}} \qquad k = 0, 1, 2, 3, 4 $$
@pause
Chaque sommet vérifie $z_k^5 = e^{2ik\pi} = 1$ : ce sont les solutions de l'équation $z^5 = 1$.
@figure
repere: oui
point: O(0 ; 0)
cercle: c de centre O rayon 1
point: A(1 ; 0)
rotation: B de A autour de O 72
rotation: C de B autour de O 72
rotation: D de C autour de O 72
rotation: E de D autour de O 72
polygone: A B C D E
angle: A O B | 2\pi/5
@fin
:::

::: conclusion À retenir
- Le quotient $q = \dfrac{z_C - z_A}{z_B - z_A}$ donne la nature d'un triangle : $\pm i$ pour rectangle isocèle, $e^{\pm i\frac{\pi}{3}}$ pour équilatéral.
- Un quadrilatère se reconnaît par ses côtés (vecteurs égaux) et ses diagonales (milieux, longueurs, angle).
- Des points sont cocycliques s'ils sont à la même distance d'un même point.
- Rotation de centre $\Omega$ et d'angle $\theta$ : $z' - \omega = e^{i\theta}(z - \omega)$.
:::

::: question 1 Nature d'un triangle
Soient $A(1 + i)$, $B(3 - i)$ et $C\left(2 + \sqrt{3} + i\sqrt{3}\right)$.
1. Calculer $z_B - z_A$ et $z_C - z_A$.
2. Calculer $q = \dfrac{z_C - z_A}{z_B - z_A}$ et déterminer la nature du triangle $ABC$.
:::

::: etape 1.1 Correction
1. $z_B - z_A = 2 - 2i$ et $z_C - z_A = \left(1 + \sqrt{3}\right) + i\left(\sqrt{3} - 1\right)$.
@pause
2. Sous forme exponentielle, $2 - 2i = 2\sqrt{2}\,e^{-i\frac{\pi}{4}}$.
@pause
Pour $z_C - z_A$ : son module au carré vaut $\left(1 + \sqrt{3}\right)^2 + \left(\sqrt{3} - 1\right)^2 = 4 + 2\sqrt{3} + 4 - 2\sqrt{3} = 8$, donc $|z_C - z_A| = 2\sqrt{2}$.
@pause
Son argument $\theta$ vérifie $\cos\theta = \dfrac{1 + \sqrt{3}}{2\sqrt{2}} = \dfrac{\sqrt{6} + \sqrt{2}}{4} = \cos\dfrac{\pi}{12}$ et $\sin\theta > 0$, donc $\theta = \dfrac{\pi}{12}$.
@pause
$$ q = \frac{2\sqrt{2}\,e^{i\frac{\pi}{12}}}{2\sqrt{2}\,e^{-i\frac{\pi}{4}}} = e^{i\left(\frac{\pi}{12} + \frac{3\pi}{12}\right)} = e^{i\frac{\pi}{3}} $$
@pause
Le triangle $ABC$ est **équilatéral**.
> prof: La valeur de cos(π/12) a été calculée au cours 4, exercice 3. On peut aussi vérifier que AB = AC = BC = 2√2.
:::

::: conclusion 1
$q = e^{i\frac{\pi}{3}}$ : le triangle $ABC$ est équilatéral.
:::

::: question 2 Un losange
Soient $A(-1)$, $B(1 - i)$, $C(3)$ et $D(1 + i)$.
1. Montrer que $ABCD$ est un parallélogramme.
2. Montrer que ses diagonales sont perpendiculaires. Quelle est la nature de $ABCD$ ?
:::

::: etape 2.1 Correction
1. $z_B - z_A = 2 - i$ et $z_C - z_D = 2 - i$ : $\overrightarrow{AB} = \overrightarrow{DC}$, donc $ABCD$ est un parallélogramme.
@pause
2. $z_C - z_A = 4$ et $z_D - z_B = 2i$, donc
$$ \frac{z_D - z_B}{z_C - z_A} = \frac{2i}{4} = \frac{1}{2}i $$
@pause
Ce quotient est imaginaire pur : $(AC) \perp (BD)$. Un parallélogramme aux diagonales perpendiculaires est un **losange**.
@pause
Ce n'est pas un carré, car $AC = 4$ et $BD = 2$ ne sont pas égales.
:::

::: conclusion 2
$ABCD$ est un losange, mais pas un carré.
:::

::: question 3 Construire un carré
Soient $A(1 + i)$ et $B(4 + 2i)$. Déterminer les affixes de $C$ et $D$ pour que $ABCD$ soit un carré de sens direct.
:::

::: etape 3.1 Correction
$D$ est l'image de $B$ par la rotation de centre $A$ et d'angle $\dfrac{\pi}{2}$ :
$$ z_D - z_A = i\,(z_B - z_A) = i(3 + i) = -1 + 3i $$
@pause
donc $z_D = 1 + i - 1 + 3i = 4i$.
@pause
$ABCD$ est un parallélogramme, donc $z_C = z_B + z_D - z_A = 4 + 2i + 4i - 1 - i = 3 + 5i$.
@figure
repere: oui
point: A(1 ; 1)
point: B(4 ; 2)
point: C(3 ; 5)
point: D(0 ; 4)
polygone: A B C D
angle: B A D | droit
@fin
:::

::: conclusion 3
$z_C = 3 + 5i$ et $z_D = 4i$.
:::

::: question 4 Points cocycliques
Soient $A(2 + 2i)$, $B(-2 + 2i)$, $C(-2 - 2i)$ et $D\left(2\sqrt{2}\right)$.
Montrer que ces quatre points sont sur un même cercle dont on précisera le centre et le rayon.
:::

::: etape 4.1 Correction
On essaie l'origine $O$ :
$$
|z_A| &= \sqrt{4 + 4} = 2\sqrt{2} \\
|z_B| &= 2\sqrt{2} \\
|z_C| &= 2\sqrt{2} \\
|z_D| &= 2\sqrt{2}
$$
@pause
Les quatre points sont sur le cercle de centre $O$ et de rayon $2\sqrt{2}$.
:::

::: conclusion 4
Les quatre points sont sur le cercle de centre $O$ et de rayon $2\sqrt{2}$.
:::
