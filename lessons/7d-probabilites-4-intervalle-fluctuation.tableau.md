---
id: 7d-probabilites-4
titre: Probabilités et échantillonnage 4 · Intervalle de fluctuation et prise de décision
chapitre: Probabilités et échantillonnage
niveau: 7e D (sciences de la nature)
---

::: etape A1 Des échantillons qui ne se ressemblent pas
Dans une grande ville, $50\,\%$ des habitants ont moins de $25$ ans. On interroge $100$ personnes au hasard : on trouve $47$ jeunes. Un autre enquêteur en trouve $54$.
@pause
La fréquence observée **varie d'un échantillon à l'autre** : c'est la **fluctuation d'échantillonnage**. Mais elle reste le plus souvent proche de $0{,}5$. Jusqu'où peut-elle s'écarter ?
:::

::: definition 1 Échantillon et fréquence
Dans une population, une proportion $p$ des individus a un caractère. Un **échantillon de taille $n$** est formé de $n$ individus choisis au hasard, de façon indépendante.
@pause
La **fréquence observée** $f$ est la proportion d'individus de l'échantillon qui ont le caractère. Le nombre de ces individus suit la loi binomiale $\mathcal{B}(n ; p)$.
:::

::: etape A2 Les fréquences se resserrent
Chaque point est un tirage : un succès est obtenu avec la probabilité $p$. La courbe suit la fréquence des succès quand la taille de l'échantillon augmente jusqu'à $100$.
@pause
Au début, la fréquence saute beaucoup ; puis elle se stabilise autour de $p$.
> prof: Changer de série pour obtenir un autre échantillon : la fréquence finale n'est jamais tout à fait la même, mais elle reste proche de p. La pause tombe à 50 tirages.
@animation
modele: echantillon | p=0.5 ; serie=1
@fin
:::

::: theoreme 1 Intervalle de fluctuation au seuil de 95 %
Si $n \ge 25$ et $0{,}2 \le p \le 0{,}8$, la fréquence $f$ d'un échantillon de taille $n$ appartient à l'intervalle
$$ I = \left[p - \frac{1}{\sqrt{n}} ; p + \frac{1}{\sqrt{n}}\right] $$
avec une probabilité d'au moins $0{,}95$.
:::

::: theoreme 2 Intervalle de fluctuation asymptotique
Si $n \ge 30$, $np \ge 5$ et $n(1 - p) \ge 5$, l'intervalle
$$ J = \left[p - 1{,}96\sqrt{\frac{p(1 - p)}{n}} ; p + 1{,}96\sqrt{\frac{p(1 - p)}{n}}\right] $$
contient $f$ avec une probabilité proche de $0{,}95$.
@pause
Il est un peu plus étroit que $I$, car $1{,}96\sqrt{p(1 - p)} \le 1{,}96 \times 0{,}5 = 0{,}98 \le 1$.
:::

::: etape A3 L'intervalle rétrécit avec la taille
Les deux lignes encadrent l'intervalle de fluctuation asymptotique pour des tailles $n = 25$, $50$, $100$, $200$, $400$ et $800$, placées à égale distance. Le segment mobile montre l'intervalle pour la taille courante.
@pause
Quand la taille **quadruple**, l'amplitude est **divisée par deux** : elle varie comme $\dfrac{1}{\sqrt{n}}$.
> prof: Le graphique est à l'échelle 5 sur les fréquences. La pause tombe sur n = 100 : avec p = 0,5, l'amplitude vaut 2 × 1,96 × 0,05 ≈ 0,196. Changer p : l'intervalle est le plus large pour p = 0,5.
@animation
modele: libre
titre: Intervalle de fluctuation
variable: n ; 25 ; 800 ; Taille de l'échantillon
param: p ; 0.2 ; 0.8 ; 0.1 ; 0.5
relation: s ; sqrt(p*(1-p))
ligne: -0.2 ; 0 ; 5.3 ; 0
ligne: 0 ; 0 ; 0 ; 5
ligne: 0 ; 5*p ; 5.3 ; 5*p
ligne: 0 ; 5*(p+1.96*s/5) ; 1 ; 5*(p+1.96*s/7.071) ; 2 ; 5*(p+1.96*s/10) ; 3 ; 5*(p+1.96*s/14.14) ; 4 ; 5*(p+1.96*s/20) ; 5 ; 5*(p+1.96*s/28.28)
ligne: 0 ; 5*(p-1.96*s/5) ; 1 ; 5*(p-1.96*s/7.071) ; 2 ; 5*(p-1.96*s/10) ; 3 ; 5*(p-1.96*s/14.14) ; 4 ; 5*(p-1.96*s/20) ; 5 ; 5*(p-1.96*s/28.28)
relation: r ; sqrt(t)
relation: x ; ln(t/25)/ln(2)
point: U ; x ; 5*(p+1.96*s/r)
point: L ; x ; 5*(p-1.96*s/r)
segment: L ; U
mesure: amplitude ; 2*1.96*s/r
notation: \frac{3{,}92\sqrt{p(1-p)}}{\sqrt{n}}
repere: 100
@fin
:::

::: methode 1 Prendre une décision
On veut tester l'hypothèse « la proportion dans la population est $p$ ».
1. Vérifier les conditions sur $n$ et $p$.
2. Calculer l'intervalle de fluctuation $I$ (ou $J$).
3. Calculer la fréquence observée $f$.
4. Si $f \in I$, on **ne rejette pas** l'hypothèse. Si $f \notin I$, on la **rejette**, avec un **risque d'erreur de 5 %**.
@pause
Ne pas rejeter ne prouve pas que l'hypothèse est vraie : l'échantillon est seulement compatible avec elle.
:::

::: exemple 1 Une pièce truquée ?
On lance $100$ fois une pièce et on obtient $62$ piles. La pièce est-elle équilibrée ?
@pause
Hypothèse : $p = 0{,}5$. Conditions : $n = 100 \ge 25$ et $0{,}2 \le p \le 0{,}8$.
$$ I = \left[0{,}5 - \frac{1}{10} ; 0{,}5 + \frac{1}{10}\right] = [0{,}4 ; 0{,}6] $$
@pause
$f = 0{,}62 \notin I$ : on rejette l'hypothèse que la pièce est équilibrée, avec un risque de $5\,\%$ de se tromper.
:::

::: conclusion À retenir
- La fréquence observée fluctue d'un échantillon à l'autre, de moins en moins quand $n$ augmente.
- Au seuil de $95\,\%$ : $\left[p - \dfrac{1}{\sqrt{n}} ; p + \dfrac{1}{\sqrt{n}}\right]$, ou l'intervalle asymptotique $p \pm 1{,}96\sqrt{\dfrac{p(1 - p)}{n}}$.
- $f$ hors de l'intervalle : on rejette l'hypothèse avec un risque de $5\,\%$ ; sinon on ne la rejette pas.
:::

::: question 1 Calculer un intervalle de fluctuation
Dans une population, $p = 0{,}5$. On prélève un échantillon de taille $n = 100$.
1. Donner l'intervalle $I$ du théorème 1.
2. Donner l'intervalle asymptotique $J$, à $10^{-3}$ près.
:::

::: etape 1.1 Correction
1. $\dfrac{1}{\sqrt{100}} = 0{,}1$, donc $I = [0{,}4 ; 0{,}6]$.
@pause
2. $np = n(1 - p) = 50 \ge 5$. $1{,}96\sqrt{\dfrac{0{,}25}{100}} = 1{,}96 \times 0{,}05 = 0{,}098$.
:::

::: conclusion 1
$I = [0{,}4 ; 0{,}6]$ et $J = [0{,}402 ; 0{,}598]$.
:::

::: question 2 Une publicité est-elle honnête ?
Une entreprise affirme que $90\,\%$ de ses clients sont satisfaits. Sur $200$ clients interrogés au hasard, $170$ se disent satisfaits. Peut-on mettre en doute l'affirmation ?
:::

::: etape 2.1 Correction
Hypothèse $p = 0{,}9$. On utilise l'intervalle asymptotique : $n = 200 \ge 30$, $np = 180 \ge 5$ et $n(1 - p) = 20 \ge 5$.
@pause
$$ 1{,}96\sqrt{\frac{0{,}9 \times 0{,}1}{200}} \approx 0{,}042 \qquad J \approx [0{,}858 ; 0{,}942] $$
@pause
$f = \dfrac{170}{200} = 0{,}85 \notin J$.
:::

::: conclusion 2
On rejette l'affirmation de l'entreprise, avec un risque d'erreur de $5\,\%$.
:::

::: question 3 Une naissance sur deux
Dans le monde, environ $51{,}2\,\%$ des naissances sont des garçons. Dans une maternité, on compte $260$ garçons sur $500$ naissances. Ce résultat est-il surprenant ?
:::

::: etape 3.1 Correction
Hypothèse $p = 0{,}512$, $n = 500$ : les conditions du théorème 1 sont vérifiées.
@pause
$\dfrac{1}{\sqrt{500}} \approx 0{,}045$, donc $I \approx [0{,}467 ; 0{,}557]$.
@pause
$f = \dfrac{260}{500} = 0{,}52 \in I$.
:::

::: conclusion 3
Le résultat n'est pas surprenant : on ne rejette pas l'hypothèse $p = 0{,}512$ pour cette maternité.
:::

::: question 4 Choisir la taille de l'échantillon
Quelle taille $n$ faut-il pour que l'intervalle $I$ du théorème 1 ait une amplitude d'au plus $0{,}05$ ?
:::

::: etape 4.1 Correction
L'amplitude de $I$ vaut $\dfrac{2}{\sqrt{n}}$.
$$ \frac{2}{\sqrt{n}} \le 0{,}05 \iff \sqrt{n} \ge 40 \iff n \ge 1\,600 $$
:::

::: conclusion 4
Il faut un échantillon d'au moins $1\,600$ individus.
:::
