---
id: 7d-complexes-1
titre: Nombres complexes 1 · Forme algébrique et opérations
chapitre: Nombres complexes
niveau: 7e D (sciences de la nature)
---

::: etape A1 Une équation sans solution réelle
Cherchons un nombre $x$ tel que $x^2 + 1 = 0$, c'est-à-dire $x^2 = -1$.
@pause
Dans $\R$, un carré est toujours positif ou nul : **cette équation n'a pas de solution réelle**.
@pause
Au XVIe siècle, pour résoudre des équations du troisième degré, les mathématiciens italiens (Cardan, Bombelli) ont osé calculer avec un nombre « imaginaire » dont le carré vaut $-1$. Ces calculs donnaient des résultats justes.
@pause
On va donc **agrandir** l'ensemble des réels en lui ajoutant un nombre noté $i$ tel que ==$i^2 = -1$==.
> prof: Insister sur l'idée d'agrandissement, comme on est passé de ℕ à ℤ pour soustraire, puis de ℤ à ℚ pour diviser.
:::

::: definition 1 L'ensemble des nombres complexes
On admet qu'il existe un ensemble noté $\C$, appelé **ensemble des nombres complexes**, tel que :
- $\C$ contient $\R$ ;
- $\C$ contient un nombre $i$ tel que $i^2 = -1$ ;
- l'addition et la multiplication de $\R$ se prolongent à $\C$ avec **les mêmes règles de calcul** (commutativité, associativité, distributivité, identités remarquables) ;
- tout nombre complexe $z$ s'écrit **de façon unique** $z = a + ib$ avec $a$ et $b$ réels.
@pause
L'écriture $z = a + ib$ s'appelle la **forme algébrique** de $z$.
- $a$ est la **partie réelle** de $z$, notée $\mathrm{Re}(z)$ ;
- $b$ est la **partie imaginaire** de $z$, notée $\mathrm{Im}(z)$.
:::

::: note Attention aux parties imaginaires
La partie imaginaire est un **nombre réel** : pour $z = 3 - 2i$, on a $\mathrm{Im}(z) = -2$ et non $-2i$.
@pause
- $z$ est **réel** lorsque $\mathrm{Im}(z) = 0$ ;
- $z$ est **imaginaire pur** lorsque $\mathrm{Re}(z) = 0$.
@pause
Le nombre $0$ est à la fois réel et imaginaire pur.
:::

::: exemple 1 Lire les parties réelle et imaginaire
Complétons pour chaque nombre :
- $z_1 = 4 + 7i$ : $\mathrm{Re}(z_1) = 4$ et $\mathrm{Im}(z_1) = 7$ ;
- $z_2 = -i$ : $\mathrm{Re}(z_2) = 0$ et $\mathrm{Im}(z_2) = -1$, donc $z_2$ est imaginaire pur ;
- $z_3 = \sqrt{5}$ : $\mathrm{Re}(z_3) = \sqrt{5}$ et $\mathrm{Im}(z_3) = 0$, donc $z_3$ est réel ;
- $z_4 = \dfrac{1 - 3i}{2}$ : on écrit d'abord $z_4 = \dfrac{1}{2} - \dfrac{3}{2}i$, donc $\mathrm{Re}(z_4) = \dfrac{1}{2}$ et $\mathrm{Im}(z_4) = -\dfrac{3}{2}$.
:::

::: propriete 1 Égalité de deux nombres complexes
Soient $a, b, a', b'$ des réels. Grâce à l'unicité de la forme algébrique :
$$ a + ib = a' + ib' \iff a = a' \text{ et } b = b' $$
@pause
En particulier : $a + ib = 0 \iff a = 0 \text{ et } b = 0$.
> prof: C'est l'outil qui permet de transformer une équation complexe en un système de deux équations réelles. On s'en sert dans l'exercice 3.
:::

::: propriete 2 Somme et produit
Pour $z = a + ib$ et $z' = a' + ib'$ :
$$
z + z' &= (a + a') + i(b + b') \\
z - z' &= (a - a') + i(b - b') \\
z \times z' &= (aa' - bb') + i(ab' + a'b)
$$
@pause
On ne retient pas la formule du produit : on **développe** comme dans $\R$, puis on remplace $i^2$ par $-1$.
:::

::: exemple 2 Calculer une somme et un produit
Soient $z = 2 + 3i$ et $z' = 1 - 5i$.
$$ z + z' = (2 + 1) + (3 - 5)i = 3 - 2i $$
@pause
$$
z \times z' &= (2 + 3i)(1 - 5i) \\
&= 2 - 10i + 3i - 15i^2 \\
&= 2 - 7i + 15 \\
&= 17 - 7i
$$
@pause
Avec les identités remarquables :
$$
(1 + i)^2 &= 1 + 2i + i^2 = 2i \\
(3 + 2i)(3 - 2i) &= 3^2 - (2i)^2 = 9 + 4 = 13
$$
:::

::: propriete 3 Le produit (a + ib)(a − ib)
Pour tous réels $a$ et $b$ :
$$ (a + ib)(a - ib) = a^2 - (ib)^2 = a^2 + b^2 $$
@pause
Ce produit est un **réel positif**. Il sert à calculer les inverses et les quotients.
:::

::: methode 1 Inverse et quotient
Pour écrire $\dfrac{1}{a + ib}$ ou $\dfrac{z}{a + ib}$ sous forme algébrique, on multiplie le numérateur et le dénominateur par $a - ib$ : le dénominateur devient le réel $a^2 + b^2$.
$$ \frac{1}{a + ib} = \frac{a - ib}{(a + ib)(a - ib)} = \frac{a - ib}{a^2 + b^2} $$
:::

::: exemple 3 Inverse et quotient
$$ \frac{1}{3 + 4i} = \frac{3 - 4i}{(3 + 4i)(3 - 4i)} = \frac{3 - 4i}{9 + 16} = \frac{3}{25} - \frac{4}{25}i $$
@pause
$$
\frac{1 + 2i}{1 - i} &= \frac{(1 + 2i)(1 + i)}{(1 - i)(1 + i)} \\
&= \frac{1 + i + 2i + 2i^2}{1 + 1} \\
&= \frac{-1 + 3i}{2} = -\frac{1}{2} + \frac{3}{2}i
$$
:::

::: propriete 4 Puissances de i
$$ i^0 = 1 \qquad i^1 = i \qquad i^2 = -1 \qquad i^3 = i^2 \times i = -i \qquad i^4 = (i^2)^2 = 1 $$
@pause
Les puissances de $i$ se répètent tous les quatre rangs. Si $n = 4q + r$ avec $r \in \{0, 1, 2, 3\}$, alors $i^n = (i^4)^q \times i^r = i^r$.
:::

::: exemple 4 Une grande puissance de i
On divise $2026$ par $4$ : $2026 = 4 \times 506 + 2$.
@pause
Donc $i^{2026} = i^2 = -1$.
:::

::: definition 2 Représentation dans le plan
Le plan est muni d'un repère orthonormé direct $(O ; \vec{u}, \vec{v})$.
- Au nombre $z = a + ib$, on associe le point $M(a ; b)$, appelé **image** de $z$, et le vecteur $\overrightarrow{OM}$.
- On dit que $z$ est l'**affixe** du point $M$ et du vecteur $\overrightarrow{OM}$. On note $M(z)$.
@pause
Les réels sont sur l'axe des abscisses (axe réel), les imaginaires purs sur l'axe des ordonnées (axe imaginaire).
@figure
repere: oui
point: O(0 ; 0) | O
point: M(3 ; 2) | M(3 + 2i)
point: H(3 ; 0) | cache
point: K(0 ; 2) | cache
segment: [OM]
segment: [MH] [MK] | pointillé
point: N(-2 ; -1) | N(-2 - i)
point: P(0 ; -3) | P(-3i)
point: Q(-4 ; 0) | Q(-4)
@fin
:::

::: etape A2 Déplacer un point du plan complexe
Faites glisser le point M. Lisez sa partie réelle sur l'axe horizontal et sa partie imaginaire sur l'axe vertical.
> prof: Au départ, tirer M. Le placer sur l'axe horizontal (réel), puis sur l'axe vertical (imaginaire pur). Faire dire aux élèves l'affixe à chaque position.
@animation
modele: libre
titre: Affixe d'un point
duree: 1
param: a ; -4 ; 4 ; 0.5 ; 3
param: b ; -3 ; 3 ; 0.5 ; 2
ligne: -4.5 ; 0 ; 4.5 ; 0
ligne: 0 ; -3.5 ; 0 ; 3.5
legende: Re ; 4.3 ; 0.3
legende: Im ; 0.3 ; 3.3
point: O ; 0 ; 0
point: M ; a ; b
point: H ; xm ; 0
point: K ; 0 ; ym
segment: M ; H
segment: M ; K
vecteur: O ; M
mesure: im ; ym
notation: \mathrm{Im}(z)
courbe: non
@fin
:::

::: propriete 5 Somme et vecteurs
Si $\vec{w}$ a pour affixe $z$ et $\vec{w}\,'$ a pour affixe $z'$, alors $\vec{w} + \vec{w}\,'$ a pour affixe $z + z'$.
@pause
Géométriquement, le point d'affixe $z + z'$ est le quatrième sommet du **parallélogramme** construit sur $\overrightarrow{OM}$ et $\overrightarrow{OM'}$.
:::

::: etape A3 La somme dessine un parallélogramme
A a pour affixe $z = a + ib$ et B pour affixe $z' = c + id$. Le point S a pour affixe $z + z'$. Quelle figure forment O, A, S et B ?
> prof: Au départ, A vaut 3 + i et B vaut 1 + 2i, donc S vaut 4 + 3i. Tirer A ou B : OASB reste un parallélogramme. Placer B en −A pour obtenir S en O.
@animation
modele: libre
titre: Somme de deux complexes
duree: 1
param: a ; -3 ; 3 ; 0.5 ; 3
param: b ; -3 ; 3 ; 0.5 ; 1
param: c ; -3 ; 3 ; 0.5 ; 1
param: d ; -3 ; 3 ; 0.5 ; 2
ligne: -6 ; 0 ; 6 ; 0
ligne: 0 ; -6 ; 0 ; 6
point: O ; 0 ; 0
point: A ; a ; b
point: B ; c ; d
point: S ; xa+xb ; ya+yb
vecteur: O ; A
vecteur: O ; B
vecteur: O ; S
segment: A ; S
segment: B ; S
mesure: res ; xs
notation: \mathrm{Re}(z+z')
courbe: non
@fin
:::

::: conclusion À retenir
- $i^2 = -1$ et tout complexe s'écrit de façon unique $z = a + ib$, avec $a = \mathrm{Re}(z)$ et $b = \mathrm{Im}(z)$ réels.
- On calcule comme dans $\R$ puis on remplace $i^2$ par $-1$.
- Pour un quotient, on multiplie en haut et en bas par $a - ib$.
- Deux complexes sont égaux quand ils ont même partie réelle et même partie imaginaire.
- $z = a + ib$ est l'affixe du point $M(a ; b)$.
:::

::: question 1 Parties réelle et imaginaire
Donner la partie réelle et la partie imaginaire de chaque nombre, puis dire s'il est réel ou imaginaire pur :
$$ z_1 = (1 + i)^2 \qquad z_2 = (2 - i)(2 + i) \qquad z_3 = i(3 - i) $$
:::

::: etape 1.1 Correction
$$
z_1 &= 1 + 2i + i^2 = 2i \\
z_2 &= 4 - i^2 = 5 \\
z_3 &= 3i - i^2 = 1 + 3i
$$
@pause
- $\mathrm{Re}(z_1) = 0$ et $\mathrm{Im}(z_1) = 2$ : $z_1$ est imaginaire pur.
- $\mathrm{Re}(z_2) = 5$ et $\mathrm{Im}(z_2) = 0$ : $z_2$ est réel.
- $\mathrm{Re}(z_3) = 1$ et $\mathrm{Im}(z_3) = 3$ : $z_3$ n'est ni réel ni imaginaire pur.
:::

::: conclusion 1
$z_1 = 2i$ est imaginaire pur, $z_2 = 5$ est réel et $z_3 = 1 + 3i$ n'est ni l'un ni l'autre.
:::

::: question 2 Produit et quotient
Écrire sous forme algébrique :
$$ A = (3 - i)(2 + i) \qquad B = \frac{2 - i}{1 + 2i} \qquad C = \frac{1}{i} $$
:::

::: etape 2.1 Correction
$$ A = 6 + 3i - 2i - i^2 = 7 + i $$
@pause
$$
B &= \frac{(2 - i)(1 - 2i)}{(1 + 2i)(1 - 2i)} \\
&= \frac{2 - 4i - i + 2i^2}{1 + 4} \\
&= \frac{-5i}{5} = -i
$$
@pause
$$ C = \frac{1 \times (-i)}{i \times (-i)} = \frac{-i}{-i^2} = \frac{-i}{1} = -i $$
> prof: Faire remarquer que B et C sont égaux. Pour C, on peut aussi dire que i × (−i) = 1, donc l'inverse de i est −i.
:::

::: conclusion 2
$A = 7 + i$, $B = -i$ et $C = -i$.
:::

::: question 3 Trouver deux réels
Déterminer les réels $x$ et $y$ tels que $(x + iy)(1 + i) = 3 + i$.
:::

::: etape 3.1 Correction
On développe le membre de gauche :
$$ (x + iy)(1 + i) = x + ix + iy + i^2 y = (x - y) + i(x + y) $$
@pause
Par égalité des parties réelles et imaginaires :
$$ \begin{cases} x - y = 3 \\ x + y = 1 \end{cases} $$
@pause
En ajoutant les deux équations : $2x = 4$, donc $x = 2$, puis $y = 1 - 2 = -1$.
@pause
**Vérification** : $(2 - i)(1 + i) = 2 + 2i - i - i^2 = 3 + i$.
:::

::: conclusion 3
$x = 2$ et $y = -1$.
:::

::: question 4 Puissances de i
Calculer $i^{2027} + i^{2028}$.
:::

::: etape 4.1 Correction
$2027 = 4 \times 506 + 3$, donc $i^{2027} = i^3 = -i$.
@pause
$2028 = 4 \times 507$, donc $i^{2028} = i^0 = 1$.
@pause
Ainsi $i^{2027} + i^{2028} = 1 - i$.
:::

::: conclusion 4
$i^{2027} + i^{2028} = 1 - i$.
:::

::: question 5 Selon la valeur d'un paramètre
Soit $m$ un réel et $z = (m - 1) + i(m^2 - 1)$.
1. Pour quelles valeurs de $m$ le nombre $z$ est-il réel ?
2. Pour quelles valeurs de $m$ est-il imaginaire pur ?
:::

::: etape 5.1 Correction
1. $z$ est réel si et seulement si $\mathrm{Im}(z) = 0$, soit $m^2 - 1 = 0$, donc $m = 1$ ou $m = -1$.
@pause
2. $z$ est imaginaire pur si et seulement si $\mathrm{Re}(z) = 0$, soit $m = 1$.
@pause
Pour $m = 1$, on obtient $z = 0$, qui est à la fois réel et imaginaire pur.
:::

::: conclusion 5
$z$ est réel pour $m = 1$ ou $m = -1$, et imaginaire pur pour $m = 1$.
:::
