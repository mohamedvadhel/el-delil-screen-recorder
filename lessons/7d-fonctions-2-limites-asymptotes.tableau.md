---
id: 7d-fonctions-2
titre: Généralités sur les fonctions 2 · Limites, asymptotes et branches infinies
chapitre: Généralités sur les fonctions
niveau: 7e D (sciences de la nature)
---

::: rappel Limites des fonctions de référence
$$ \lim_{x \to +\infty} x^n = +\infty \qquad \lim_{x \to +\infty} \sqrt{x} = +\infty \qquad \lim_{x \to \pm\infty} \frac{1}{x} = 0 $$
@pause
$$ \lim_{x \to 0^+} \frac{1}{x} = +\infty \qquad \lim_{x \to 0^-} \frac{1}{x} = -\infty $$
@pause
Les règles de calcul (somme, produit, quotient) sont celles des suites, avec les mêmes **formes indéterminées** :
$$ \infty - \infty \qquad 0 \times \infty \qquad \frac{\infty}{\infty} \qquad \frac{0}{0} $$
:::

::: propriete 1 Polynômes et fonctions rationnelles en l'infini
- En $+\infty$ ou $-\infty$, un polynôme a la même limite que son **terme de plus haut degré**.
- Une fonction rationnelle a la même limite que le **quotient des termes de plus haut degré** de son numérateur et de son dénominateur.
@pause
$$ \lim_{x \to -\infty} \frac{3x^2 - x + 1}{2x - 5} &= \lim_{x \to -\infty} \frac{3x^2}{2x} \\ &= \lim_{x \to -\infty} \frac{3x}{2} \\ &= -\infty $$
:::

::: methode 1 Limite en un point où le dénominateur s'annule
Pour $\lim\limits_{x \to a} \dfrac{u(x)}{v(x)}$ avec $v(a) = 0$ et $u(a) \ne 0$, on étudie le **signe** de $v(x)$ à gauche et à droite de $a$.
@pause
Exemple : $f(x) = \dfrac{x + 2}{x - 1}$. En $1$, le numérateur tend vers $3 > 0$.
- Si $x \to 1^+$, alors $x - 1 \to 0^+$ et $f(x) \to +\infty$.
- Si $x \to 1^-$, alors $x - 1 \to 0^-$ et $f(x) \to -\infty$.
:::

::: theoreme 1 Comparaison et encadrement
Les théorèmes des suites restent vrais pour les fonctions, au voisinage de $+\infty$, de $-\infty$ ou d'un réel $a$.
- Si $f(x) \ge g(x)$ et $\lim g = +\infty$, alors $\lim f = +\infty$.
- Si $g(x) \le f(x) \le h(x)$ et $\lim g = \lim h = \ell$, alors $\lim f = \ell$.
:::

::: propriete 2 Limite d'une fonction composée
Si $\lim\limits_{x \to a} u(x) = b$ et $\lim\limits_{X \to b} g(X) = c$, alors $\lim\limits_{x \to a} g(u(x)) = c$.
@pause
Exemple : $\lim\limits_{x \to +\infty} \sqrt{\dfrac{4x + 1}{x}}$. On pose $X = \dfrac{4x + 1}{x}$, qui tend vers $4$, et $\sqrt{X} \to 2$. La limite vaut $2$.
:::

::: definition 1 Asymptotes verticale et horizontale
- Si $\lim\limits_{x \to a} f(x) = \pm\infty$ (à gauche ou à droite), la droite $x = a$ est **asymptote verticale** à la courbe.
- Si $\lim\limits_{x \to +\infty} f(x) = b$ (ou en $-\infty$), la droite $y = b$ est **asymptote horizontale** à la courbe en $+\infty$ (ou en $-\infty$).
:::

::: etape A1 Une hyperbole et ses asymptotes
On trace $f(x) = b + \dfrac{1}{x - a}$. Les deux asymptotes sont les droites $x = a$ et $y = b$.
@pause
Quand on s'approche de $a$, la courbe monte ou descend sans fin ; quand $x$ s'éloigne, elle se colle à $y = b$.
> prof: Déplacer le centre C(a ; b) avec la souris. La mesure donne l'écart à l'asymptote horizontale : il diminue quand la progression avance.
@animation
modele: asymptotes | a=1 ; b=1
@fin
:::

::: definition 2 Asymptote oblique
La droite $\Delta : y = ax + b$ (avec $a \ne 0$) est **asymptote oblique** à la courbe en $+\infty$ si :
$$ \lim_{x \to +\infty} \left[f(x) - (ax + b)\right] = 0 $$
(De même en $-\infty$.)
@pause
Le **signe** de $f(x) - (ax + b)$ donne la **position** de la courbe : au-dessus de $\Delta$ s'il est positif, en dessous s'il est négatif.
:::

::: etape A2 L'écart à l'asymptote oblique
On trace $f(x) = x + 1 + \dfrac{k}{x - 1}$ et la droite $y = x + 1$. Le segment mesure l'écart vertical entre la courbe et la droite à l'abscisse $x$.
@pause
Quand $x$ augmente, l'écart $\dfrac{k}{x - 1}$ tend vers $0$ : la droite est asymptote oblique.
> prof: La pause tombe en x = 5, où l'écart vaut k/4 = 0,25 pour k = 1. Le signe de l'écart est positif : la courbe est au-dessus de la droite pour x > 1.
@animation
modele: libre
titre: Asymptote oblique
variable: x ; 2 ; 9 ; Abscisse de M
param: k ; 0.5 ; 2 ; 0.5 ; 1
ligne: 0 ; 0 ; 9.5 ; 0
ligne: 0 ; 0 ; 0 ; 11
ligne: 0 ; 1 ; 9.5 ; 10.5
ligne: 1.5 ; 2.5+k/0.5 ; 2 ; 3+k ; 2.5 ; 3.5+k/1.5 ; 3 ; 4+k/2 ; 4 ; 5+k/3 ; 5 ; 6+k/4 ; 6 ; 7+k/5 ; 7 ; 8+k/6 ; 8 ; 9+k/7 ; 9 ; 10+k/8
relation: x ; t
point: M ; x ; x+1+k/(x-1)
ligne: x ; x+1 ; x ; x+1+k/(x-1)
mesure: ecart ; k/(x-1)
notation: f(x)-(x+1)
repere: 5
@fin
:::

::: methode 2 Trouver une asymptote oblique
Pour une fonction rationnelle, on fait la **division** du numérateur par le dénominateur pour écrire $f(x) = ax + b + r(x)$ avec $\lim r(x) = 0$.
@pause
$$ f(x) = \frac{x^2 + x - 1}{x - 1} = x + 2 + \frac{1}{x - 1} $$
@pause
$f(x) - (x + 2) = \dfrac{1}{x - 1} \to 0$ en $\pm\infty$ : la droite $y = x + 2$ est asymptote oblique.
:::

::: definition 3 Branches paraboliques
On suppose $\lim\limits_{x \to +\infty} f(x) = \pm\infty$, sans asymptote. On calcule $\lim\limits_{x \to +\infty} \dfrac{f(x)}{x}$.
- Si elle vaut $\pm\infty$ : **branche parabolique de direction l'axe des ordonnées** (comme $x^2$).
- Si elle vaut $0$ : **branche parabolique de direction l'axe des abscisses** (comme $\sqrt{x}$).
- Si elle vaut $a \ne 0$, on calcule $\lim [f(x) - ax]$ : si elle est infinie, **branche parabolique de direction la droite** $y = ax$.
:::

::: conclusion À retenir
- En l'infini : polynôme → terme de plus haut degré ; fonction rationnelle → quotient des termes de plus haut degré.
- $\lim\limits_{x \to a} f(x) = \pm\infty$ : asymptote verticale $x = a$.
- $\lim\limits_{x \to \pm\infty} f(x) = b$ : asymptote horizontale $y = b$.
- $\lim [f(x) - (ax + b)] = 0$ : asymptote oblique $y = ax + b$ ; le signe de la différence donne la position.
- Sans asymptote, on étudie $\dfrac{f(x)}{x}$ pour trouver la direction de la branche parabolique.
:::

::: question 1 Calculer des limites
1. $\lim\limits_{x \to +\infty} \dfrac{2x^3 - x}{5x^3 + 4}$
2. $\lim\limits_{x \to 2^-} \dfrac{3}{x - 2}$
3. $\lim\limits_{x \to +\infty} \left(\sqrt{x^2 + 1} - x\right)$
:::

::: etape 1.1 Correction
1. Quotient des termes de plus haut degré : $\dfrac{2x^3}{5x^3} = \dfrac{2}{5}$. La limite vaut $\dfrac{2}{5}$.
@pause
2. Si $x \to 2^-$, alors $x - 2 \to 0^-$, et $3 > 0$ : la limite vaut $-\infty$.
@pause
3. Forme $\infty - \infty$ : on multiplie par la quantité conjuguée.
$$ \sqrt{x^2 + 1} - x = \frac{(x^2 + 1) - x^2}{\sqrt{x^2 + 1} + x} = \frac{1}{\sqrt{x^2 + 1} + x} \to 0 $$
:::

::: conclusion 1
Les limites valent $\dfrac{2}{5}$, $-\infty$ et $0$.
:::

::: question 2 Asymptotes d'une fonction rationnelle
Soit $f(x) = \dfrac{x^2 + x - 1}{x - 1}$ sur $\R \setminus \{1\}$.
1. Étudier les limites en $1$ et donner l'asymptote verticale.
2. Montrer que $y = x + 2$ est asymptote oblique et étudier la position de la courbe par rapport à elle.
:::

::: etape 2.1 Correction
1. En $1$, le numérateur tend vers $1 > 0$. Donc $\lim\limits_{x \to 1^+} f(x) = +\infty$ et $\lim\limits_{x \to 1^-} f(x) = -\infty$ : la droite $x = 1$ est asymptote verticale.
@pause
2. On vérifie que $(x + 2)(x - 1) + 1 = x^2 + x - 1$, donc $f(x) = x + 2 + \dfrac{1}{x - 1}$.
@pause
$f(x) - (x + 2) = \dfrac{1}{x - 1} \to 0$ en $\pm\infty$ : $y = x + 2$ est asymptote oblique.
@pause
$\dfrac{1}{x - 1} > 0$ si $x > 1$ et $< 0$ si $x < 1$.
:::

::: conclusion 2
Asymptotes : $x = 1$ et $y = x + 2$. La courbe est au-dessus de l'asymptote oblique pour $x > 1$ et en dessous pour $x < 1$.
:::

::: question 3 Encadrement
Calculer $\lim\limits_{x \to +\infty} \dfrac{2x + \cos x}{x}$.
:::

::: etape 3.1 Correction
Pour $x > 0$, $-1 \le \cos x \le 1$ donne :
$$ \frac{2x - 1}{x} \le \frac{2x + \cos x}{x} \le \frac{2x + 1}{x} $$
@pause
Soit $2 - \dfrac{1}{x} \le f(x) \le 2 + \dfrac{1}{x}$, et les deux bornes tendent vers $2$.
:::

::: conclusion 3
D'après le théorème d'encadrement, la limite vaut $2$.
:::

::: question 4 Branche parabolique
Soit $f(x) = x + \sqrt{x}$ sur $[0 ; +\infty[$. Étudier la branche infinie en $+\infty$.
:::

::: etape 4.1 Correction
$\lim\limits_{x \to +\infty} f(x) = +\infty$. Puis :
$$ \frac{f(x)}{x} = 1 + \frac{1}{\sqrt{x}} \to 1 $$
@pause
On calcule ensuite $f(x) - x = \sqrt{x} \to +\infty$.
:::

::: conclusion 4
La courbe admet en $+\infty$ une branche parabolique de direction la droite $y = x$.
:::
