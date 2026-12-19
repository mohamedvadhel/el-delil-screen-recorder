---
id: 7d-complexes-4
titre: Nombres complexes 4 · Forme trigonométrique et forme exponentielle
chapitre: Nombres complexes
niveau: 7e D (sciences de la nature)
---

::: definition 1 Forme trigonométrique
Tout complexe $z$ **non nul** de module $r$ et d'argument $\theta$ s'écrit
$$ z = r\left(\cos\theta + i\sin\theta\right) \qquad \text{avec } r > 0 $$
@pause
C'est la **forme trigonométrique** de $z$. Elle vient de $a = r\cos\theta$ et $b = r\sin\theta$.
:::

::: propriete 1 Égalité de deux formes trigonométriques
Pour $r > 0$ et $r' > 0$ :
$$ r(\cos\theta + i\sin\theta) = r'(\cos\theta' + i\sin\theta') \iff r = r' \text{ et } \theta \equiv \theta' \;[2\pi] $$
:::

::: note Pièges classiques
Le nombre devant la parenthèse doit être **strictement positif**, et la parenthèse doit être exactement $\cos\theta + i\sin\theta$.
@pause
- $-2\left(\cos\dfrac{\pi}{5} + i\sin\dfrac{\pi}{5}\right)$ n'est pas une forme trigonométrique. Comme $-1 = \cos\pi + i\sin\pi$, ce nombre vaut $2\left(\cos\dfrac{6\pi}{5} + i\sin\dfrac{6\pi}{5}\right)$.
@pause
- $\cos\theta - i\sin\theta$ n'est pas écrit sous forme trigonométrique : il vaut $\cos(-\theta) + i\sin(-\theta)$.
:::

::: exemple 1 Passer de la forme algébrique à la forme trigonométrique
$z = -1 - i$ : $r = \sqrt{2}$, $\cos\theta = -\dfrac{\sqrt{2}}{2}$, $\sin\theta = -\dfrac{\sqrt{2}}{2}$, donc $\theta = -\dfrac{3\pi}{4}$.
$$ -1 - i = \sqrt{2}\left(\cos\left(-\frac{3\pi}{4}\right) + i\sin\left(-\frac{3\pi}{4}\right)\right) $$
@pause
Dans l'autre sens, on calcule les cosinus et sinus :
$$ 4\left(\cos\frac{\pi}{6} + i\sin\frac{\pi}{6}\right) = 4\left(\frac{\sqrt{3}}{2} + \frac{1}{2}i\right) = 2\sqrt{3} + 2i $$
:::

::: propriete 2 Produit de deux formes trigonométriques
Avec les formules d'addition $\cos(\theta + \theta') = \cos\theta\cos\theta' - \sin\theta\sin\theta'$ et $\sin(\theta + \theta') = \sin\theta\cos\theta' + \cos\theta\sin\theta'$ :
$$
&(\cos\theta + i\sin\theta)(\cos\theta' + i\sin\theta') \\
&= (\cos\theta\cos\theta' - \sin\theta\sin\theta') + i(\sin\theta\cos\theta' + \cos\theta\sin\theta') \\
&= \cos(\theta + \theta') + i\sin(\theta + \theta')
$$
@pause
Multiplier deux complexes, c'est **multiplier les modules** et **ajouter les arguments**. C'est la démonstration de la règle vue au cours 3.
:::

::: etape A1 Multiplier, c'est tourner et agrandir
On multiplie $z$ par $w = r(\cos\theta + i\sin\theta)$. Le vecteur associé à $z$ tourne de l'angle $\theta$ et sa longueur est multipliée par $r$.
> prof: Au départ, déplacer le point bleu. Avec z = 2 + i et r = 1,5, choisir Quart de tour : le produit vaut −1,5 + 3i. Régler r à 1 pour ne garder que la rotation : multiplier par un complexe de module 1, c'est tourner.
@animation
modele: complexe | x=2 ; y=1 ; r=1.5
@fin
:::

::: definition 2 La notation exponentielle
Pour tout réel $\theta$, on note
$$ e^{i\theta} = \cos\theta + i\sin\theta $$
@pause
Alors tout complexe non nul de module $r$ et d'argument $\theta$ s'écrit
$$ z = r\,e^{i\theta} \qquad \text{avec } r > 0 $$
C'est la **forme exponentielle** de $z$.
@pause
Exemples : $e^{i0} = 1$, $e^{i\frac{\pi}{2}} = i$, $e^{i\pi} = -1$ et $e^{-i\frac{\pi}{2}} = -i$.
:::

::: propriete 3 Règles de calcul avec e^(iθ)
Pour tous réels $\theta$ et $\theta'$ et tout entier $n$ :
$$
e^{i\theta} \times e^{i\theta'} &= e^{i(\theta + \theta')} \\
\frac{1}{e^{i\theta}} &= e^{-i\theta} \\
\frac{e^{i\theta}}{e^{i\theta'}} &= e^{i(\theta - \theta')} \\
\overline{e^{i\theta}} &= e^{-i\theta} \\
\left(e^{i\theta}\right)^n &= e^{in\theta} \\
\left|e^{i\theta}\right| &= 1
$$
@pause
Ce sont les mêmes règles que pour l'exponentielle réelle : c'est la raison de la notation.
:::

::: propriete 4 Formule de Moivre
Pour tout réel $\theta$ et tout entier $n$ :
$$ \left(\cos\theta + i\sin\theta\right)^n = \cos(n\theta) + i\sin(n\theta) $$
@pause
C'est la règle $\left(e^{i\theta}\right)^n = e^{in\theta}$ écrite sans la notation exponentielle.
:::

::: propriete 5 Formules d'Euler
En ajoutant puis en soustrayant $e^{i\theta} = \cos\theta + i\sin\theta$ et $e^{-i\theta} = \cos\theta - i\sin\theta$ :
$$
\cos\theta &= \frac{e^{i\theta} + e^{-i\theta}}{2} \\
\sin\theta &= \frac{e^{i\theta} - e^{-i\theta}}{2i}
$$
:::

::: methode 1 Calculer une puissance
Pour calculer $z^n$, on écrit $z$ sous forme exponentielle, puis on applique $\left(r\,e^{i\theta}\right)^n = r^n e^{in\theta}$.
:::

::: exemple 2 Calculer (1 + i) puissance 12
$1 + i = \sqrt{2}\,e^{i\frac{\pi}{4}}$, donc
$$
(1 + i)^{12} &= \left(\sqrt{2}\right)^{12} e^{i\frac{12\pi}{4}} \\
&= 64\,e^{3i\pi} = 64\,e^{i\pi} = -64
$$
@pause
On a utilisé $3\pi = \pi + 2\pi$. En développant, on aurait eu douze facteurs à multiplier.
:::

::: etape A2 Les puissances successives de z
P, Q, R et S sont les images de $z$, $z^2$, $z^3$ et $z^4$, avec $z = \rho\,e^{i\theta}$. L'angle $\theta$ augmente. Comment varient les arguments des puissances ?
> prof: Avec ρ = 1, les quatre points restent sur le cercle unité. Au repère, θ = 45° (π/4) : S est en −1. La lecture donne θ et l'argument de z⁴, en degrés. Avec ρ = 1,2, les points s'éloignent : le module de zⁿ vaut ρⁿ.
@animation
modele: libre
titre: Puissances d'un complexe
variable: \theta ; 15 ; 90 ; Argument de z ; °
param: rho ; 0.8 ; 1.2 ; 0.1 ; 1
notation: rho ; \rho
ligne: -2.5 ; 0 ; 2.5 ; 0
ligne: 0 ; -2.5 ; 0 ; 2.5
relation: th ; pi*t/180
point: O ; 0 ; 0
cercle: O ; 1
liaison: P ; O ; rho ; th
liaison: Q ; O ; rho^2 ; 2*th
liaison: R ; O ; rho^3 ; 3*th
liaison: S ; O ; rho^4 ; 4*th
vecteur: O ; P
vecteur: O ; Q
vecteur: O ; R
vecteur: O ; S
mesure: arg ; 4*t ; °
notation: \arg(z^4)
repere: 45
@fin
:::

::: methode 2 Factoriser par l'angle moitié
Pour écrire $1 + e^{i\theta}$ sous forme exponentielle, on met $e^{i\frac{\theta}{2}}$ en facteur :
$$
1 + e^{i\theta} &= e^{i\frac{\theta}{2}}\left(e^{-i\frac{\theta}{2}} + e^{i\frac{\theta}{2}}\right) \\
&= 2\cos\frac{\theta}{2}\; e^{i\frac{\theta}{2}}
$$
@pause
Ce n'est une forme exponentielle que si $\cos\dfrac{\theta}{2} > 0$. Par exemple, pour $\theta = \dfrac{\pi}{3}$ : $1 + e^{i\frac{\pi}{3}} = 2\cos\dfrac{\pi}{6}\,e^{i\frac{\pi}{6}} = \sqrt{3}\,e^{i\frac{\pi}{6}}$.
:::

::: conclusion À retenir
- $z = r(\cos\theta + i\sin\theta) = r\,e^{i\theta}$ avec $r = |z| > 0$ et $\theta = \arg z$.
- $r\,e^{i\theta} \times r'\,e^{i\theta'} = r r'\,e^{i(\theta + \theta')}$ et $\left(r\,e^{i\theta}\right)^n = r^n e^{in\theta}$.
- Moivre : $(\cos\theta + i\sin\theta)^n = \cos n\theta + i\sin n\theta$.
- Euler : $\cos\theta = \dfrac{e^{i\theta} + e^{-i\theta}}{2}$ et $\sin\theta = \dfrac{e^{i\theta} - e^{-i\theta}}{2i}$.
- Forme algébrique pour additionner, forme exponentielle pour multiplier, diviser et élever à une puissance.
:::

::: question 1 Changer de forme
1. Écrire sous forme exponentielle : $z_1 = -2 + 2i$, $z_2 = -3i$, $z_3 = -4$.
2. Écrire sous forme algébrique : $z_4 = 2\,e^{i\frac{\pi}{3}}$ et $z_5 = \sqrt{2}\,e^{-i\frac{3\pi}{4}}$.
:::

::: etape 1.1 Correction
1. $|z_1| = \sqrt{8} = 2\sqrt{2}$, $\cos\theta = -\dfrac{\sqrt{2}}{2}$ et $\sin\theta = \dfrac{\sqrt{2}}{2}$, donc $z_1 = 2\sqrt{2}\,e^{i\frac{3\pi}{4}}$.
@pause
$z_2 = 3\,e^{-i\frac{\pi}{2}}$ et $z_3 = 4\,e^{i\pi}$.
@pause
2. $z_4 = 2\left(\dfrac{1}{2} + i\dfrac{\sqrt{3}}{2}\right) = 1 + i\sqrt{3}$.
@pause
$z_5 = \sqrt{2}\left(-\dfrac{\sqrt{2}}{2} - i\dfrac{\sqrt{2}}{2}\right) = -1 - i$.
:::

::: conclusion 1
$z_1 = 2\sqrt{2}\,e^{i\frac{3\pi}{4}}$, $z_2 = 3\,e^{-i\frac{\pi}{2}}$, $z_3 = 4\,e^{i\pi}$, $z_4 = 1 + i\sqrt{3}$ et $z_5 = -1 - i$.
:::

::: question 2 Une puissance
Calculer $\left(1 - i\sqrt{3}\right)^6$.
:::

::: etape 2.1 Correction
$|1 - i\sqrt{3}| = 2$, $\cos\theta = \dfrac{1}{2}$ et $\sin\theta = -\dfrac{\sqrt{3}}{2}$, donc $1 - i\sqrt{3} = 2\,e^{-i\frac{\pi}{3}}$.
@pause
$$ \left(1 - i\sqrt{3}\right)^6 = 2^6\,e^{-6i\frac{\pi}{3}} = 64\,e^{-2i\pi} = 64 $$
:::

::: conclusion 2
$\left(1 - i\sqrt{3}\right)^6 = 64$.
:::

::: question 3 Valeurs exactes de cos(π/12) et sin(π/12)
Soit $Z = \dfrac{1 + i}{\sqrt{3} + i}$.
1. Écrire $Z$ sous forme exponentielle.
2. Écrire $Z$ sous forme algébrique.
3. En déduire $\cos\dfrac{\pi}{12}$ et $\sin\dfrac{\pi}{12}$.
:::

::: etape 3.1 Correction
1. $1 + i = \sqrt{2}\,e^{i\frac{\pi}{4}}$ et $\sqrt{3} + i = 2\,e^{i\frac{\pi}{6}}$, donc
$$ Z = \frac{\sqrt{2}}{2}\,e^{i\left(\frac{\pi}{4} - \frac{\pi}{6}\right)} = \frac{\sqrt{2}}{2}\,e^{i\frac{\pi}{12}} $$
@pause
2.
$$
Z &= \frac{(1 + i)(\sqrt{3} - i)}{(\sqrt{3} + i)(\sqrt{3} - i)} = \frac{\sqrt{3} - i + i\sqrt{3} + 1}{4} \\
&= \frac{\sqrt{3} + 1}{4} + i\,\frac{\sqrt{3} - 1}{4}
$$
@pause
3. Par identification, $\dfrac{\sqrt{2}}{2}\cos\dfrac{\pi}{12} = \dfrac{\sqrt{3} + 1}{4}$ et $\dfrac{\sqrt{2}}{2}\sin\dfrac{\pi}{12} = \dfrac{\sqrt{3} - 1}{4}$, donc
$$
\cos\frac{\pi}{12} &= \frac{\sqrt{3} + 1}{2\sqrt{2}} = \frac{\sqrt{6} + \sqrt{2}}{4} \\
\sin\frac{\pi}{12} &= \frac{\sqrt{3} - 1}{2\sqrt{2}} = \frac{\sqrt{6} - \sqrt{2}}{4}
$$
:::

::: conclusion 3
$\cos\dfrac{\pi}{12} = \dfrac{\sqrt{6} + \sqrt{2}}{4}$ et $\sin\dfrac{\pi}{12} = \dfrac{\sqrt{6} - \sqrt{2}}{4}$.
:::

::: question 4 Moivre pour cos 3θ
En développant $(\cos\theta + i\sin\theta)^3$ de deux façons, exprimer $\cos 3\theta$ en fonction de $\cos\theta$.
:::

::: etape 4.1 Correction
D'après Moivre, $(\cos\theta + i\sin\theta)^3 = \cos 3\theta + i\sin 3\theta$.
@pause
Avec $(a + b)^3 = a^3 + 3a^2 b + 3ab^2 + b^3$, en notant $c = \cos\theta$ et $s = \sin\theta$ :
$$
(c + is)^3 &= c^3 + 3c^2(is) + 3c(is)^2 + (is)^3 \\
&= \left(c^3 - 3cs^2\right) + i\left(3c^2 s - s^3\right)
$$
@pause
Les parties réelles sont égales, et $s^2 = 1 - c^2$ :
$$ \cos 3\theta = c^3 - 3c\left(1 - c^2\right) = 4\cos^3\theta - 3\cos\theta $$
:::

::: conclusion 4
$\cos 3\theta = 4\cos^3\theta - 3\cos\theta$.
:::

::: question 5 Linéariser avec Euler
Montrer que $\cos^2\theta = \dfrac{1 + \cos 2\theta}{2}$.
:::

::: etape 5.1 Correction
$$
\cos^2\theta &= \left(\frac{e^{i\theta} + e^{-i\theta}}{2}\right)^2 = \frac{e^{2i\theta} + 2 + e^{-2i\theta}}{4} \\
&= \frac{1}{2} + \frac{1}{2} \times \frac{e^{2i\theta} + e^{-2i\theta}}{2} = \frac{1 + \cos 2\theta}{2}
$$
@pause
On a utilisé $e^{i\theta} \times e^{-i\theta} = e^0 = 1$, puis la formule d'Euler pour l'angle $2\theta$.
:::

::: conclusion 5
$\cos^2\theta = \dfrac{1 + \cos 2\theta}{2}$.
:::
