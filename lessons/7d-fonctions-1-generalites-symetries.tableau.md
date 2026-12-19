---
id: 7d-fonctions-1
titre: Généralités sur les fonctions 1 · Ensemble de définition et symétries
chapitre: Généralités sur les fonctions
niveau: 7e D (sciences de la nature)
---

::: rappel Ensemble de définition
L'**ensemble de définition** $D_f$ d'une fonction $f$ est l'ensemble des réels $x$ pour lesquels $f(x)$ existe.
@pause
Les trois conditions à surveiller :
- un **dénominateur** doit être non nul ;
- sous une **racine carrée**, la quantité doit être positive ou nulle ;
- plus tard dans l'année : l'argument d'un logarithme doit être strictement positif.
:::

::: exemple 1 Trouver un ensemble de définition
Soit $f(x) = \dfrac{\sqrt{x + 2}}{x - 1}$.
@pause
Il faut $x + 2 \ge 0$, soit $x \ge -2$, et $x - 1 \ne 0$, soit $x \ne 1$.
$$ D_f = [-2 ; 1[ \cup ]1 ; +\infty[ $$
:::

::: definition 1 Fonction paire, fonction impaire
Soit $f$ définie sur un ensemble $D$ **symétrique par rapport à 0** (si $x \in D$, alors $-x \in D$).
- $f$ est **paire** si $f(-x) = f(x)$ pour tout $x \in D$ : sa courbe est symétrique par rapport à l'**axe des ordonnées**.
- $f$ est **impaire** si $f(-x) = -f(x)$ pour tout $x \in D$ : sa courbe est symétrique par rapport à l'**origine** $O$.
@pause
Exemples : $x \mapsto x^2$, $x \mapsto |x|$ et $\cos$ sont paires ; $x \mapsto x^3$, $x \mapsto \dfrac{1}{x}$ et $\sin$ sont impaires.
:::

::: propriete 1 Axe de symétrie
Dans un repère orthogonal, la droite d'équation $x = a$ est un **axe de symétrie** de la courbe de $f$ si, pour tout $x$ tel que $a + h$ et $a - h$ sont dans $D_f$ :
$$ f(a - h) = f(a + h) $$
Ce qui revient à : $f(2a - x) = f(x)$ pour tout $x \in D_f$, avec $2a - x \in D_f$.
:::

::: propriete 2 Centre de symétrie
Le point $\Omega(a ; b)$ est un **centre de symétrie** de la courbe de $f$ si, pour tout $x \in D_f$, $2a - x \in D_f$ et :
$$ f(2a - x) + f(x) = 2b $$
@pause
Autrement dit, $\Omega$ est le **milieu** des points $M(x ; f(x))$ et $M'(2a - x ; f(2a - x))$.
:::

::: etape A1 Un centre de symétrie
On trace $f(x) = x^3 - 3x^2 + 2 + b$. Le point $M$ parcourt la courbe et $N$ est son symétrique par rapport à $C(1 ; b)$.
@pause
$N$ reste sur la courbe : $C$ est un centre de symétrie. La mesure affiche $f(x) + f(2 - x)$, qui reste égale à $2b$.
> prof: Déplacer b : la courbe monte ou descend avec son centre, et la somme vaut toujours 2b. Faire remarquer que C est le milieu de [MN] à chaque instant.
@animation
modele: libre
titre: Centre de symétrie
variable: x ; -1 ; 1 ; Abscisse de M
param: b ; -1 ; 1 ; 0.5 ; 0
ligne: -1.5 ; 0 ; 3.5 ; 0
ligne: 0 ; -3 ; 0 ; 3
ligne: -1 ; -2+b ; -0.75 ; -0.109+b ; -0.5 ; 1.12+b ; -0.25 ; 1.8+b ; 0 ; 2+b ; 0.25 ; 1.83+b ; 0.5 ; 1.38+b ; 0.75 ; 0.734+b ; 1 ; 0+b
ligne: 1 ; 0+b ; 1.25 ; -0.734+b ; 1.5 ; -1.38+b ; 1.75 ; -1.83+b ; 2 ; -2+b ; 2.25 ; -1.8+b ; 2.5 ; -1.12+b ; 2.75 ; 0.109+b ; 3 ; 2+b
relation: x ; t
relation: y ; x^3-3*x^2+2+b
point: C ; 1 ; b
point: M ; x ; y
point: N ; 2-x ; (2-x)^3-3*(2-x)^2+2+b
segment: M ; N
mesure: somme ; y+(2-x)^3-3*(2-x)^2+2+b
notation: f(x)+f(2-x)
repere: -0.5
@fin
:::

::: exemple 2 Démontrer un centre de symétrie
Montrons que $\Omega(1 ; 0)$ est centre de symétrie de la courbe de $f(x) = x^3 - 3x^2 + 2$, définie sur $\R$.
@pause
Pour tout réel $x$, $2 - x \in \R$ et :
$$
f(2 - x) &= (2 - x)^3 - 3(2 - x)^2 + 2 \\
&= 8 - 12x + 6x^2 - x^3 - 12 + 12x - 3x^2 + 2 \\
&= -x^3 + 3x^2 - 2
$$
@pause
Donc $f(2 - x) + f(x) = 0 = 2 \times 0$ : $\Omega(1 ; 0)$ est bien centre de symétrie.
:::

::: definition 2 Fonction périodique
$f$ est **périodique de période $T > 0$** si, pour tout $x \in D_f$, $x + T \in D_f$ et $f(x + T) = f(x)$.
@pause
Sa courbe se reproduit par **translation** de vecteur $T\,\vec{\imath}$. On l'étudie sur un intervalle de longueur $T$.
@pause
$\cos$ et $\sin$ sont $2\pi$-périodiques ; $x \mapsto \cos(ax)$ est $\dfrac{2\pi}{|a|}$-périodique.
:::

::: methode 1 Réduire l'intervalle d'étude
- Si $f$ est paire ou impaire, on l'étudie sur $D_f \cap [0 ; +\infty[$, puis on complète par symétrie.
- Si $f$ est $T$-périodique, on l'étudie sur un intervalle de longueur $T$, puis on complète par translation.
- Les deux se combinent : $\cos$ est paire et $2\pi$-périodique, on l'étudie sur $[0 ; \pi]$.
:::

::: note Fonctions associées
La courbe de $x \mapsto f(x - a) + b$ est l'image de celle de $f$ par la translation de vecteur $a\,\vec{\imath} + b\,\vec{\jmath}$.
@pause
La courbe de $x \mapsto -f(x)$ est la symétrique de celle de $f$ par rapport à l'axe des abscisses, et celle de $x \mapsto |f(x)|$ s'obtient en remplaçant les parties sous l'axe par leurs symétriques.
:::

::: conclusion À retenir
- Paire : $f(-x) = f(x)$, symétrie par rapport à l'axe des ordonnées ; impaire : $f(-x) = -f(x)$, symétrie par rapport à $O$.
- Axe $x = a$ : $f(2a - x) = f(x)$.
- Centre $\Omega(a ; b)$ : $f(2a - x) + f(x) = 2b$.
- Périodique : $f(x + T) = f(x)$ ; on réduit l'intervalle d'étude grâce aux symétries et à la période.
:::

::: question 1 Parité
Étudier la parité des fonctions suivantes.
1. $f(x) = \dfrac{x^2 + 1}{x^2 - 4}$
2. $g(x) = x^3 - 5x$
3. $h(x) = x^2 + x$
:::

::: etape 1.1 Correction
1. $D_f = \R \setminus \{-2 ; 2\}$ est symétrique par rapport à $0$, et $f(-x) = \dfrac{(-x)^2 + 1}{(-x)^2 - 4} = f(x)$ : $f$ est paire.
@pause
2. $D_g = \R$ et $g(-x) = -x^3 + 5x = -g(x)$ : $g$ est impaire.
@pause
3. $h(1) = 2$ et $h(-1) = 0$ : on n'a ni $h(-1) = h(1)$ ni $h(-1) = -h(1)$.
:::

::: conclusion 1
$f$ est paire, $g$ est impaire, et $h$ n'est ni paire ni impaire.
:::

::: question 2 Axe de symétrie
Soit $f(x) = x^2 - 6x + 4$. Montrer que la droite d'équation $x = 3$ est un axe de symétrie de sa courbe.
:::

::: etape 2.1 Correction
Pour tout réel $x$, $6 - x \in \R$ et :
$$
f(6 - x) &= (6 - x)^2 - 6(6 - x) + 4 \\
&= 36 - 12x + x^2 - 36 + 6x + 4 \\
&= x^2 - 6x + 4 = f(x)
$$
:::

::: conclusion 2
$f(2 \times 3 - x) = f(x)$ : la droite $x = 3$ est un axe de symétrie de la courbe.
:::

::: question 3 Centre de symétrie d'une fonction homographique
Soit $f(x) = \dfrac{2x + 1}{x - 1}$ définie sur $\R \setminus \{1\}$. Montrer que $\Omega(1 ; 2)$ est centre de symétrie de sa courbe.
:::

::: etape 3.1 Correction
Si $x \ne 1$, alors $2 - x \ne 1$. On écrit d'abord $f(x) = 2 + \dfrac{3}{x - 1}$.
@pause
$$ f(2 - x) = 2 + \frac{3}{(2 - x) - 1} = 2 + \frac{3}{1 - x} = 2 - \frac{3}{x - 1} $$
@pause
$$ f(2 - x) + f(x) = 4 = 2 \times 2 $$
:::

::: conclusion 3
$\Omega(1 ; 2)$, point d'intersection des asymptotes, est centre de symétrie de la courbe.
:::

::: question 4 Fonction périodique
Soit $f(x) = \cos(2x) + \sin(2x)$.
1. Montrer que $f$ est $\pi$-périodique.
2. Sur quel intervalle suffit-il de l'étudier ?
:::

::: etape 4.1 Correction
1. Pour tout réel $x$ :
$$ f(x + \pi) = \cos(2x + 2\pi) + \sin(2x + 2\pi) = \cos(2x) + \sin(2x) = f(x) $$
@pause
2. Il suffit de l'étudier sur un intervalle de longueur $\pi$, par exemple $[0 ; \pi]$, puis de compléter la courbe par translations de vecteur $\pi\,\vec{\imath}$.
:::

::: conclusion 4
$f$ est $\pi$-périodique ; on l'étudie sur $[0 ; \pi]$.
:::
