---
id: 7d-complexes-3
titre: Nombres complexes 3 · Argument
chapitre: Nombres complexes
niveau: 7e D (sciences de la nature)
---

::: rappel 1 Angles orientés et cercle trigonométrique
- Une mesure d'angle orienté est définie à un multiple de $2\pi$ près. On écrit $\theta \equiv \theta' \;[2\pi]$ lorsque $\theta' = \theta + 2k\pi$ avec $k$ entier.
- Valeurs à connaître :
$$
\cos 0 &= 1, \quad \sin 0 = 0 \\
\cos \frac{\pi}{6} &= \frac{\sqrt{3}}{2}, \quad \sin \frac{\pi}{6} = \frac{1}{2} \\
\cos \frac{\pi}{4} &= \sin \frac{\pi}{4} = \frac{\sqrt{2}}{2} \\
\cos \frac{\pi}{3} &= \frac{1}{2}, \quad \sin \frac{\pi}{3} = \frac{\sqrt{3}}{2} \\
\cos \frac{\pi}{2} &= 0, \quad \sin \frac{\pi}{2} = 1
$$
:::

::: etape A1 Revoir le cercle trigonométrique
Le point M parcourt le cercle de rayon 1. Ses coordonnées sont $(\cos\theta ; \sin\theta)$.
> prof: Lire cos θ et sin θ aux angles remarquables. Rappeler que cos(π − θ) = −cos θ et sin(−θ) = −sin θ : ils servent à trouver les arguments dans les autres quadrants.
@animation
modele: trigo
@fin
:::

::: definition 1 Argument d'un complexe non nul
Soit $z$ un complexe **non nul** et $M$ son image dans le repère orthonormé direct $(O ; \vec{u}, \vec{v})$.
@pause
On appelle **argument** de $z$ toute mesure $\theta$ de l'angle orienté $\left(\vec{u}, \overrightarrow{OM}\right)$. On note $\arg z = \theta \;[2\pi]$.
@pause
Le nombre $0$ n'a **pas d'argument** : le point $O$ ne définit aucune direction.
:::

::: etape A2 Module et argument d'un point
Le point M tourne sur le cercle de centre O et de rayon $r$. Le module de son affixe reste égal à $r$ ; l'argument $\theta$ augmente.
> prof: Le curseur r change le module. La lecture donne l'argument θ en degrés et Re(z) = r cos θ. Arrêter au repère (θ = 135°) et demander l'affixe de M pour r = 2 : M a pour affixe −√2 + i√2.
@animation
modele: libre
titre: Module et argument
variable: \theta ; 0 ; 360 ; Argument de z ; °
param: r ; 1 ; 3 ; 0.5 ; 2
ligne: -3.5 ; 0 ; 3.5 ; 0
ligne: 0 ; -3.5 ; 0 ; 3.5
point: O ; 0 ; 0
cercle: O ; r
liaison: M ; O ; r ; pi*t/180
ligne: xm ; ym ; xm ; 0
ligne: xm ; ym ; 0 ; ym
vecteur: O ; M
trace: M
mesure: re ; xm
notation: \mathrm{Re}(z) = r\cos\theta
courbe: non
repere: 135
@fin
:::

::: propriete 1 Lien entre forme algébrique, module et argument
Si $z = a + ib \neq 0$ a pour module $r = |z|$ et pour argument $\theta$, alors
$$ a = r\cos\theta \qquad b = r\sin\theta $$
@pause
donc
$$ \cos\theta = \frac{a}{r} \qquad \sin\theta = \frac{b}{r} $$
:::

::: methode 1 Trouver un argument
1. Calculer le module $r = \sqrt{a^2 + b^2}$.
2. Calculer $\cos\theta = \dfrac{a}{r}$ et $\sin\theta = \dfrac{b}{r}$.
3. Reconnaître un angle connu qui a ce cosinus **et** ce sinus.
@pause
Il faut utiliser les deux : le cosinus seul ne suffit pas, car $\theta$ et $-\theta$ ont le même cosinus.
:::

::: exemple 1 Arguments de nombres usuels
Pour $z = 1 + i$ : $r = \sqrt{2}$, $\cos\theta = \dfrac{1}{\sqrt{2}} = \dfrac{\sqrt{2}}{2}$ et $\sin\theta = \dfrac{\sqrt{2}}{2}$, donc $\arg z = \dfrac{\pi}{4} \;[2\pi]$.
@pause
Pour $z = -1 + i\sqrt{3}$ : $r = \sqrt{1 + 3} = 2$, $\cos\theta = -\dfrac{1}{2}$ et $\sin\theta = \dfrac{\sqrt{3}}{2}$, donc $\arg z = \dfrac{2\pi}{3} \;[2\pi]$.
@pause
Pour $z = \sqrt{3} - i$ : $r = 2$, $\cos\theta = \dfrac{\sqrt{3}}{2}$ et $\sin\theta = -\dfrac{1}{2}$, donc $\arg z = -\dfrac{\pi}{6} \;[2\pi]$.
:::

::: propriete 2 Cas particuliers
Pour un réel $k > 0$ :
$$
\arg k &= 0 \;[2\pi] \\
\arg(-k) &= \pi \;[2\pi] \\
\arg(ik) &= \frac{\pi}{2} \;[2\pi] \\
\arg(-ik) &= -\frac{\pi}{2} \;[2\pi]
$$
@pause
Pour $z$ non nul :
- $z$ est réel $\iff \arg z \equiv 0 \;[\pi]$ ;
- $z$ est imaginaire pur $\iff \arg z \equiv \dfrac{\pi}{2} \;[\pi]$.
:::

::: propriete 3 Arguments et opérations
Pour $z$ et $z'$ non nuls et $n$ entier naturel :
$$
\arg(z \times z') &= \arg z + \arg z' \;[2\pi] \\
\arg(z^n) &= n \arg z \;[2\pi] \\
\arg\left(\frac{1}{z}\right) &= -\arg z \;[2\pi] \\
\arg\left(\frac{z}{z'}\right) &= \arg z - \arg z' \;[2\pi] \\
\arg \overline{z} &= -\arg z \;[2\pi] \\
\arg(-z) &= \arg z + \pi \;[2\pi]
$$
@pause
Les arguments se comportent comme des logarithmes : le produit devient une somme.
> prof: La démonstration de la règle du produit vient au cours suivant, avec la forme trigonométrique.
:::

::: exemple 2 Argument d'une puissance
$\arg(1 + i) = \dfrac{\pi}{4}$, donc $\arg\left((1 + i)^8\right) = 8 \times \dfrac{\pi}{4} = 2\pi \equiv 0 \;[2\pi]$.
@pause
Ainsi $(1 + i)^8$ est un réel strictement positif. Son module vaut $\left(\sqrt{2}\right)^8 = 16$, donc $(1 + i)^8 = 16$.
:::

::: conclusion À retenir
- Un argument de $z \neq 0$ est une mesure de $\left(\vec{u}, \overrightarrow{OM}\right)$, définie à $2\pi$ près.
- $\cos\theta = \dfrac{a}{|z|}$ et $\sin\theta = \dfrac{b}{|z|}$ : on utilise toujours les deux.
- L'argument d'un produit est la somme des arguments, celui d'un quotient la différence.
- $0$ n'a pas d'argument.
:::

::: question 1 Modules et arguments
Déterminer le module et un argument de :
$$ z_1 = -3 \qquad z_2 = 2i \qquad z_3 = 1 - i \qquad z_4 = -\sqrt{3} - i $$
:::

::: etape 1.1 Correction
- $|z_1| = 3$ et $z_1$ est réel négatif : $\arg z_1 = \pi \;[2\pi]$.
@pause
- $|z_2| = 2$ et $z_2$ est imaginaire pur de partie imaginaire positive : $\arg z_2 = \dfrac{\pi}{2} \;[2\pi]$.
@pause
- $|z_3| = \sqrt{2}$, $\cos\theta = \dfrac{\sqrt{2}}{2}$ et $\sin\theta = -\dfrac{\sqrt{2}}{2}$ : $\arg z_3 = -\dfrac{\pi}{4} \;[2\pi]$.
@pause
- $|z_4| = \sqrt{3 + 1} = 2$, $\cos\theta = -\dfrac{\sqrt{3}}{2}$ et $\sin\theta = -\dfrac{1}{2}$ : $\arg z_4 = -\dfrac{5\pi}{6} \;[2\pi]$.
:::

::: conclusion 1
$\arg z_1 = \pi$, $\arg z_2 = \dfrac{\pi}{2}$, $\arg z_3 = -\dfrac{\pi}{4}$ et $\arg z_4 = -\dfrac{5\pi}{6}$, à $2\pi$ près.
:::

::: question 2 Calculer cos(5π/12)
Soient $z_1 = 1 + i$ et $z_2 = \sqrt{3} + i$.
1. Donner le module et un argument de $z_1$, de $z_2$, puis de $z_1 z_2$.
2. Écrire $z_1 z_2$ sous forme algébrique.
3. En déduire les valeurs exactes de $\cos\dfrac{5\pi}{12}$ et $\sin\dfrac{5\pi}{12}$.
:::

::: etape 2.1 Correction
1. $|z_1| = \sqrt{2}$ et $\arg z_1 = \dfrac{\pi}{4}$ ; $|z_2| = 2$ et $\arg z_2 = \dfrac{\pi}{6}$.
@pause
Donc $|z_1 z_2| = 2\sqrt{2}$ et $\arg(z_1 z_2) = \dfrac{\pi}{4} + \dfrac{\pi}{6} = \dfrac{5\pi}{12} \;[2\pi]$.
@pause
2. $z_1 z_2 = (1 + i)(\sqrt{3} + i) = \sqrt{3} + i + i\sqrt{3} + i^2 = \left(\sqrt{3} - 1\right) + i\left(\sqrt{3} + 1\right)$.
@pause
3. Par la propriété 1 du cours :
$$
\cos\frac{5\pi}{12} &= \frac{\sqrt{3} - 1}{2\sqrt{2}} = \frac{\sqrt{6} - \sqrt{2}}{4} \\
\sin\frac{5\pi}{12} &= \frac{\sqrt{3} + 1}{2\sqrt{2}} = \frac{\sqrt{6} + \sqrt{2}}{4}
$$
> prof: On a multiplié en haut et en bas par √2. Contrôle à la calculatrice : cos(5π/12) ≈ 0,259.
:::

::: conclusion 2
$\cos\dfrac{5\pi}{12} = \dfrac{\sqrt{6} - \sqrt{2}}{4}$ et $\sin\dfrac{5\pi}{12} = \dfrac{\sqrt{6} + \sqrt{2}}{4}$.
:::

::: question 3 Quand une puissance est-elle réelle ?
Soit $z = 1 + i\sqrt{3}$.
1. Donner le module et un argument de $z$.
2. Pour quels entiers naturels $n$ le nombre $z^n$ est-il réel ?
3. Calculer $z^6$.
:::

::: etape 3.1 Correction
1. $|z| = \sqrt{1 + 3} = 2$, $\cos\theta = \dfrac{1}{2}$ et $\sin\theta = \dfrac{\sqrt{3}}{2}$, donc $\arg z = \dfrac{\pi}{3} \;[2\pi]$.
@pause
2. $\arg(z^n) = \dfrac{n\pi}{3}$. Le nombre non nul $z^n$ est réel si et seulement si $\dfrac{n\pi}{3} \equiv 0 \;[\pi]$, c'est-à-dire $\dfrac{n}{3}$ entier : **$n$ est un multiple de 3**.
@pause
3. $|z^6| = 2^6 = 64$ et $\arg(z^6) = 6 \times \dfrac{\pi}{3} = 2\pi \equiv 0 \;[2\pi]$. Donc $z^6 = 64$.
:::

::: conclusion 3
$z^n$ est réel lorsque $n$ est un multiple de 3, et $z^6 = 64$.
:::

::: question 4 Argument d'un quotient
Déterminer un argument de $Z = \dfrac{-1 + i}{1 + i\sqrt{3}}$.
:::

::: etape 4.1 Correction
$-1 + i$ a pour module $\sqrt{2}$, avec $\cos\theta = -\dfrac{\sqrt{2}}{2}$ et $\sin\theta = \dfrac{\sqrt{2}}{2}$ : son argument est $\dfrac{3\pi}{4}$.
@pause
$1 + i\sqrt{3}$ a pour argument $\dfrac{\pi}{3}$ (exercice 3).
@pause
Donc $\arg Z = \dfrac{3\pi}{4} - \dfrac{\pi}{3} = \dfrac{9\pi - 4\pi}{12} = \dfrac{5\pi}{12} \;[2\pi]$.
:::

::: conclusion 4
$\arg Z = \dfrac{5\pi}{12} \;[2\pi]$.
:::
