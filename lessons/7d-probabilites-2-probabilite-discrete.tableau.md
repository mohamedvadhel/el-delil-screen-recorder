---
id: 7d-probabilites-2
titre: Probabilités et échantillonnage 2 · Probabilité discrète et loi binomiale
chapitre: Probabilités et échantillonnage
niveau: 7e D (sciences de la nature)
---

::: rappel Vocabulaire
- L'**univers** $\Omega$ est l'ensemble des issues d'une expérience aléatoire ; un **événement** est une partie de $\Omega$.
- $\overline{A}$ est l'événement **contraire** de $A$ ; $A \cap B$ : « $A$ et $B$ » ; $A \cup B$ : « $A$ ou $B$ ».
@pause
$$ P(\overline{A}) = 1 - P(A) \qquad P(A \cup B) = P(A) + P(B) - P(A \cap B) $$
@pause
En situation d'**équiprobabilité** : $P(A) = \dfrac{\text{nombre d'issues favorables}}{\text{nombre total d'issues}}$, qu'on calcule avec le dénombrement.
:::

::: definition 1 Probabilité conditionnelle
Soit $B$ un événement tel que $P(B) \ne 0$. La probabilité de $A$ **sachant** $B$ est :
$$ P_B(A) = \frac{P(A \cap B)}{P(B)} \qquad \text{d'où} \qquad P(A \cap B) = P(B) \times P_B(A) $$
:::

::: propriete 1 Arbre pondéré et probabilités totales
Dans un **arbre pondéré** :
- la somme des probabilités des branches issues d'un même nœud vaut $1$ ;
- la probabilité d'un chemin est le **produit** des probabilités de ses branches.
@pause
**Formule des probabilités totales** : si $B_1$, …, $B_n$ forment une partition de $\Omega$, alors
$$ P(A) = P(A \cap B_1) + \dots + P(A \cap B_n) $$
Dans un arbre : on **additionne** les chemins qui mènent à $A$.
:::

::: definition 2 Événements indépendants
$A$ et $B$ sont **indépendants** si $P(A \cap B) = P(A) \times P(B)$.
@pause
Si $P(B) \ne 0$, cela revient à $P_B(A) = P(A)$ : savoir que $B$ est réalisé ne change pas la probabilité de $A$.
:::

::: definition 3 Variable aléatoire
Une **variable aléatoire** $X$ associe un nombre réel à chaque issue. Sa **loi** donne les valeurs $x_i$ et les probabilités $p_i = P(X = x_i)$, avec $\sum p_i = 1$.
@pause
$$
E(X) &= \sum p_i\,x_i \qquad \text{(espérance)} \\
V(X) &= \sum p_i\,(x_i - E(X))^2 = E(X^2) - E(X)^2 \qquad \sigma(X) = \sqrt{V(X)}
$$
@pause
L'espérance est la **valeur moyenne** de $X$ sur un grand nombre de répétitions ; l'écart-type mesure la dispersion.
:::

::: definition 4 Épreuve de Bernoulli et loi binomiale
Une **épreuve de Bernoulli** a deux issues : succès, de probabilité $p$, et échec, de probabilité $1 - p$.
@pause
On répète $n$ fois, de façon **indépendante**, la même épreuve de Bernoulli. Le nombre $X$ de succès suit la **loi binomiale** $\mathcal{B}(n ; p)$ :
$$ P(X = k) = \binom{n}{k}\,p^k\,(1 - p)^{n - k} \qquad k = 0, 1, \dots, n $$
@pause
$$ E(X) = np \qquad V(X) = np(1 - p) $$
:::

::: demonstration 1 D'où vient la formule
Un chemin avec $k$ succès et $n - k$ échecs a pour probabilité $p^k(1 - p)^{n - k}$, par indépendance.
@pause
Il y a autant de tels chemins que de façons de placer les $k$ succès parmi les $n$ épreuves : $\dbinom{n}{k}$.
:::

::: etape A1 La loi binomiale pour dix essais
Les barres donnent $P(X = k)$ pour $X$ de loi $\mathcal{B}(10 ; p)$. La courbe donne la probabilité cumulée $P(X \le k)$.
@pause
Quand $p$ augmente, les barres se déplacent vers la droite : l'espérance $10p$ augmente.
> prof: Pour p = 0,5, la loi est symétrique autour de 5 et P(X ≤ 5) ≈ 62 %. Passer à p = 0,25 : c'est l'exercice 4 du QCM, la barre la plus haute est en k = 2.
@animation
modele: binomiale | p=0.5
@fin
:::

::: exemple 1 Un arbre pondéré
Dans un lycée, $60\,\%$ des élèves sont en série D et $40\,\%$ en série C. $70\,\%$ des élèves de D et $80\,\%$ des élèves de C réussissent le bac. On choisit un élève au hasard.
@pause
$$ P(R) = 0{,}6 \times 0{,}7 + 0{,}4 \times 0{,}8 = 0{,}42 + 0{,}32 = 0{,}74 $$
@pause
Sachant qu'il a réussi, la probabilité qu'il soit en D vaut $P_R(D) = \dfrac{0{,}42}{0{,}74} \approx 0{,}57$.
:::

::: conclusion À retenir
- $P_B(A) = \dfrac{P(A \cap B)}{P(B)}$ ; dans un arbre, on multiplie le long d'un chemin et on additionne les chemins.
- Indépendance : $P(A \cap B) = P(A)P(B)$.
- $E(X) = \sum p_ix_i$, $V(X) = E(X^2) - E(X)^2$, $\sigma = \sqrt{V}$.
- Loi binomiale $\mathcal{B}(n ; p)$ : $P(X = k) = \dbinom{n}{k}p^k(1 - p)^{n - k}$, $E = np$, $V = np(1 - p)$.
:::

::: question 1 Tirage simultané
Une urne contient $5$ boules rouges et $3$ boules noires. On tire simultanément $2$ boules.
1. Quelle est la probabilité d'obtenir $2$ boules rouges ?
2. Quelle est la probabilité d'obtenir au moins une boule noire ?
:::

::: etape 1.1 Correction
1. Il y a $\dbinom{8}{2} = 28$ tirages équiprobables, dont $\dbinom{5}{2} = 10$ avec deux rouges : $P = \dfrac{10}{28} = \dfrac{5}{14}$.
@pause
2. « Au moins une noire » est le contraire de « deux rouges » : $P = 1 - \dfrac{5}{14} = \dfrac{9}{14}$.
:::

::: conclusion 1
$P(\text{2 rouges}) = \dfrac{5}{14}$ et $P(\text{au moins une noire}) = \dfrac{9}{14}$.
:::

::: question 2 Un test de dépistage
Une maladie touche $2\,\%$ d'une population. Un test est positif chez $95\,\%$ des malades et chez $3\,\%$ des personnes saines. On teste une personne au hasard.
1. Calculer la probabilité que le test soit positif.
2. Le test est positif : quelle est la probabilité que la personne soit malade ?
:::

::: etape 2.1 Correction
1. Probabilités totales, avec $M$ « malade » et $T$ « test positif » :
$$ P(T) = 0{,}02 \times 0{,}95 + 0{,}98 \times 0{,}03 = 0{,}019 + 0{,}0294 = 0{,}0484 $$
@pause
2.
$$ P_T(M) = \frac{P(M \cap T)}{P(T)} = \frac{0{,}019}{0{,}0484} \approx 0{,}39 $$
> prof: Résultat surprenant à discuter : la maladie est rare, donc la plupart des tests positifs viennent de personnes saines.
:::

::: conclusion 2
$P(T) = 0{,}0484$ et $P_T(M) \approx 0{,}39$ : moins de $4$ positifs sur $10$ sont réellement malades.
:::

::: question 3 Un jeu de dé
On lance un dé équilibré. On gagne $10$ points avec un $6$, $2$ points avec un $4$ ou un $5$, et on perd $3$ points sinon. $X$ est le gain.
1. Donner la loi de $X$.
2. Calculer $E(X)$ et $V(X)$. Le jeu est-il favorable au joueur ?
:::

::: etape 3.1 Correction
1. $P(X = 10) = \dfrac{1}{6}$, $P(X = 2) = \dfrac{2}{6}$, $P(X = -3) = \dfrac{3}{6}$.
@pause
2. $E(X) = \dfrac{10 + 4 - 9}{6} = \dfrac{5}{6}$.
@pause
$E(X^2) = \dfrac{100 + 2 \times 4 + 3 \times 9}{6} = \dfrac{135}{6} = 22{,}5$, donc $V(X) = 22{,}5 - \dfrac{25}{36} \approx 21{,}81$.
:::

::: conclusion 3
$E(X) = \dfrac{5}{6} > 0$ : le jeu est favorable au joueur, qui gagne en moyenne $0{,}83$ point par partie. $V(X) \approx 21{,}81$ et $\sigma \approx 4{,}67$.
:::

::: question 4 Répondre au hasard à un QCM
Un QCM comporte $10$ questions, avec $4$ réponses dont une seule juste. Un élève répond au hasard. $X$ est le nombre de bonnes réponses.
1. Justifier que $X$ suit une loi binomiale.
2. Calculer $P(X = 5)$, $P(X \ge 1)$ et $E(X)$.
:::

::: etape 4.1 Correction
1. On répète $10$ fois, de façon indépendante, une épreuve de Bernoulli de succès « bonne réponse », de probabilité $p = 0{,}25$ : $X$ suit $\mathcal{B}(10 ; 0{,}25)$.
@pause
2. $P(X = 5) = \dbinom{10}{5} \times 0{,}25^5 \times 0{,}75^5 = 252 \times 0{,}25^5 \times 0{,}75^5 \approx 0{,}058$.
@pause
$P(X \ge 1) = 1 - P(X = 0) = 1 - 0{,}75^{10} \approx 0{,}944$. Et $E(X) = 10 \times 0{,}25 = 2{,}5$.
:::

::: conclusion 4
$X \sim \mathcal{B}(10 ; 0{,}25)$, $P(X = 5) \approx 0{,}058$, $P(X \ge 1) \approx 0{,}944$ et $E(X) = 2{,}5$.
:::
