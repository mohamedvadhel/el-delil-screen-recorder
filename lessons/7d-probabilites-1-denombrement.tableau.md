---
id: 7d-probabilites-1
titre: Probabilités et échantillonnage 1 · Dénombrement
chapitre: Probabilités et échantillonnage
niveau: 7e D (sciences de la nature)
---

::: etape A1 Combien de codes ?
Un cadenas a $3$ molettes, chacune avec les chiffres de $0$ à $9$. Combien de codes différents peut-on former ?
@pause
$10$ choix pour la première molette, $10$ pour la deuxième, $10$ pour la troisième : $10 \times 10 \times 10 = 1\,000$ codes.
@pause
Et si les trois chiffres doivent être différents ? $10 \times 9 \times 8 = 720$ codes. Compter sans tout écrire, c'est le **dénombrement**.
:::

::: propriete 1 Principe multiplicatif
Si un choix se fait en plusieurs étapes successives, avec $n_1$ possibilités à la première étape, $n_2$ à la deuxième… et $n_k$ à la dernière, le nombre total de choix est :
$$ n_1 \times n_2 \times \dots \times n_k $$
@pause
Un **arbre** permet de visualiser ces choix : chaque chemin est une possibilité.
:::

::: definition 1 Listes, arrangements et permutations
Soit $E$ un ensemble à $n$ éléments et $p$ un entier.
- Une **$p$-liste** (avec répétitions possibles, l'ordre compte) : il y en a $n^p$.
- Un **arrangement** de $p$ éléments (sans répétition, l'ordre compte), pour $p \le n$ : il y en a
$$ A_n^p = n(n - 1)\cdots(n - p + 1) = \frac{n!}{(n - p)!} $$
@pause
- Une **permutation** de $E$ est un arrangement de ses $n$ éléments : il y en a $n! = 1 \times 2 \times \dots \times n$, avec la convention $0! = 1$.
:::

::: definition 2 Combinaisons
Une **combinaison** de $p$ éléments de $E$ est une **partie** de $E$ à $p$ éléments : il n'y a **ni ordre ni répétition**. Leur nombre est :
$$ C_n^p = \binom{n}{p} = \frac{n!}{p!\,(n - p)!} = \frac{A_n^p}{p!} $$
@pause
On divise par $p!$ car chaque partie correspond à $p!$ arrangements, qui ne diffèrent que par l'ordre.
:::

::: methode 1 Choisir la bonne formule
On se pose deux questions :
1. **L'ordre compte-t-il ?** (un podium, un code : oui ; une équipe, une main de cartes : non)
2. **Les répétitions sont-elles possibles ?** (tirages avec remise : oui ; sans remise : non)
@pause
$$
\begin{array}{c|c|c}
 & \text{ordre} & \text{sans ordre} \\
\hline
\text{avec répétition} & n^p & \text{(hors programme)} \\
\text{sans répétition} & A_n^p & C_n^p
\end{array}
$$
:::

::: exemple 1 Trois situations
Une classe compte $30$ élèves.
1. Élire un président, un vice-président et un secrétaire : l'ordre compte, $A_{30}^3 = 30 \times 29 \times 28 = 24\,360$.
@pause
2. Choisir une délégation de $3$ élèves : l'ordre ne compte pas, $C_{30}^3 = \dfrac{24\,360}{6} = 4\,060$.
@pause
3. Chacun des $3$ délégués choisit un jour de la semaine pour une réunion, éventuellement le même : $7^3 = 343$ possibilités.
:::

::: propriete 2 Propriétés des combinaisons
$$ \binom{n}{0} = \binom{n}{n} = 1 \qquad \binom{n}{1} = n \qquad \binom{n}{p} = \binom{n}{n - p} $$
@pause
**Formule de Pascal** : pour $1 \le p \le n - 1$,
$$ \binom{n}{p} = \binom{n - 1}{p - 1} + \binom{n - 1}{p} $$
@pause
Elle construit le **triangle de Pascal** ligne par ligne : chaque nombre est la somme des deux nombres au-dessus de lui.
$$
\begin{array}{ccccccccc}
 & & & & 1 & & & & \\
 & & & 1 & & 1 & & & \\
 & & 1 & & 2 & & 1 & & \\
 & 1 & & 3 & & 3 & & 1 & \\
1 & & 4 & & 6 & & 4 & & 1
\end{array}
$$
:::

::: theoreme 1 Formule du binôme de Newton
Pour tous réels $a$ et $b$ et tout entier $n \ge 1$ :
$$ (a + b)^n = \sum_{k = 0}^{n} \binom{n}{k}\,a^{n - k}\,b^k $$
@pause
Par exemple $(a + b)^4 = a^4 + 4a^3b + 6a^2b^2 + 4ab^3 + b^4$ : on lit les coefficients sur la ligne $4$ du triangle de Pascal.
:::

::: etape A2 Compter les chemins sur la planche de Galton
Une bille tombe sur $n$ rangées de clous ; à chaque clou, elle part à gauche ou à droite. Pour arriver dans la case $k$, elle doit partir $k$ fois à droite parmi les $n$ rangées.
@pause
Il y a donc $\dbinom{n}{k}$ chemins qui mènent à la case $k$ : les cases du milieu, qui ont le plus de chemins, reçoivent le plus de billes.
> prof: Avec n = 10 et p = 0,5, la case 5 a C(10, 5) = 252 chemins sur 2¹⁰ = 1 024. Comparer les effectifs théoriques aux billes tombées. La planche resservira au cours suivant pour la loi binomiale.
@animation
modele: galton | n=10 ; p=0.5
@fin
:::

::: conclusion À retenir
- Principe multiplicatif : on multiplie les nombres de choix de chaque étape.
- Avec ordre et répétitions : $n^p$ ; avec ordre sans répétition : $A_n^p = \dfrac{n!}{(n - p)!}$ ; sans ordre ni répétition : $\dbinom{n}{p} = \dfrac{n!}{p!(n - p)!}$.
- $\dbinom{n}{p} = \dbinom{n}{n - p}$ et formule de Pascal $\dbinom{n}{p} = \dbinom{n - 1}{p - 1} + \dbinom{n - 1}{p}$.
- $(a + b)^n = \displaystyle\sum_{k = 0}^{n} \binom{n}{k}a^{n - k}b^k$.
:::

::: question 1 Numéros de téléphone
Un numéro de téléphone mauritanien a $8$ chiffres. On suppose que le premier chiffre est $2$, $3$ ou $4$ et que les autres sont quelconques.
1. Combien de numéros peut-on former ?
2. Combien de ces numéros ont leurs $8$ chiffres tous différents ?
:::

::: etape 1.1 Correction
1. $3$ choix pour le premier chiffre, puis $10$ pour chacun des $7$ autres : $3 \times 10^7 = 30\,000\,000$.
@pause
2. $3$ choix pour le premier chiffre ; il reste ensuite $9$ chiffres pour le deuxième, $8$ pour le troisième… soit un arrangement de $7$ chiffres parmi $9$ :
$$ 3 \times A_9^7 = 3 \times \frac{9!}{2!} = 3 \times 181\,440 = 544\,320 $$
:::

::: conclusion 1
$30$ millions de numéros, dont $544\,320$ ont des chiffres tous différents.
:::

::: question 2 Un comité
Une association compte $8$ femmes et $6$ hommes. On forme un comité de $5$ personnes.
1. Combien de comités différents ?
2. Combien de comités avec exactement $3$ femmes ?
3. Combien de comités avec au moins une femme ?
:::

::: etape 2.1 Correction
1. $\dbinom{14}{5} = \dfrac{14 \times 13 \times 12 \times 11 \times 10}{120} = 2\,002$.
@pause
2. $3$ femmes parmi $8$ et $2$ hommes parmi $6$ : $\dbinom{8}{3} \times \dbinom{6}{2} = 56 \times 15 = 840$.
@pause
3. On retire les comités sans femme, formés de $5$ hommes parmi $6$ : $2\,002 - \dbinom{6}{5} = 2\,002 - 6 = 1\,996$.
:::

::: conclusion 2
$2\,002$ comités, dont $840$ avec exactement $3$ femmes et $1\,996$ avec au moins une femme.
:::

::: question 3 Anagrammes
Combien de mots (avec ou sans signification) peut-on écrire avec toutes les lettres du mot :
1. MAROC ?
2. ATLAS ?
:::

::: etape 3.1 Correction
1. Cinq lettres différentes : $5! = 120$ mots.
@pause
2. Le A apparaît deux fois : échanger les deux A donne le même mot, donc on divise par $2!$.
$$ \frac{5!}{2!} = 60 $$
:::

::: conclusion 3
$120$ anagrammes de MAROC et $60$ de ATLAS.
:::

::: question 4 Binôme de Newton
1. Développer $(x + 2)^4$.
2. Calculer $\displaystyle\sum_{k = 0}^{n} \binom{n}{k}$.
:::

::: etape 4.1 Correction
1. Coefficients $1$, $4$, $6$, $4$, $1$ :
$$ (x + 2)^4 = x^4 + 4 \times 2x^3 + 6 \times 4x^2 + 4 \times 8x + 16 = x^4 + 8x^3 + 24x^2 + 32x + 16 $$
@pause
2. Avec $a = b = 1$ : $\displaystyle\sum_{k = 0}^{n} \binom{n}{k} = (1 + 1)^n = 2^n$.
:::

::: conclusion 4
$(x + 2)^4 = x^4 + 8x^3 + 24x^2 + 32x + 16$, et $\displaystyle\sum_{k = 0}^{n} \binom{n}{k} = 2^n$ : c'est le nombre total de parties d'un ensemble à $n$ éléments.
:::
