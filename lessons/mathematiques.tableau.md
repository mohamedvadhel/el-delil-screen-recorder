---
id: mathematiques-interactives
titre: Sept expériences de mathématiques
niveau: Lycée
chapitre: Analyse, probabilités et géométrie
---

::: etape 1 De la pente à la dérivée
Sur la courbe de $f(x)=x^2-1$, déplace le point de gauche à droite. Où la tangente devient-elle horizontale ? Repère les intervalles où la pente est négative, puis positive.
> prof: À x = 0, f vaut −1 et la pente vaut 0. Compare ensuite avec le polynôme x³ − x en réglant a = 1, b = 0, c = −1 et d = 0.
@animation
modele: tangente | a=0 ; b=1 ; c=0 ; d=-1
@fin
:::

::: etape 2 Une intégrale peut-elle être négative ?
On garde $f(x)=x^2-1$. Fais varier la borne supérieure de $I(x)=\int_0^x f(u)\,du$. Compare les contributions entre 0 et 1 puis entre 1 et 2.
> prof: Commence au repère Borne initiale. I(1) vaut −2/3 et I(2) vaut 2/3. Inverse les bornes pour faire apparaître le changement de signe.
@animation
modele: integrale | b=1 ; d=-1 ; base=0
@fin
:::

::: etape 3 Une suite en escalier
Avec $u_0=0$ et $u_{n+1}=0{,}5u_n+1$, suis la construction entre la droite de la fonction et la diagonale. Vers quelle valeur se rapprochent les termes ?
> prof: Utilise le pas à pas. Le point fixe est 2. Change a en −0,5 et b en 2 pour obtenir une convergence alternée vers 4/3.
@animation
modele: suite | a=0.5 ; b=1 ; u0=0
@fin
:::

::: etape 4 Exactement cinq ou au plus cinq ?
On répète dix fois une épreuve indépendante de probabilité de succès $p=0{,}5$. Compare $P(X=5)$ et $P(X\le 5)$. Que se passe-t-il quand p augmente ?
> prof: Une seule barre donne 24,61 %. Les six premières ensemble donnent 62,30 %. Reviens au début et déplace le curseur sous les barres.
@animation
modele: binomiale | p=0.5
@fin
:::

::: etape 5 Tourner autour de O
Fais tourner le triangle dans le sens direct. Prévois l’image du sommet $A(2,1)$ après un quart de tour. Quelle longueur est conservée ?
> prof: A devient (−1,2). La distance au centre reste égale à la racine de 5. Déplace A avant de recommencer.
@animation
modele: rotation | x=2 ; y=1
@fin
:::

::: etape 6 Agrandir et changer de côté
Fais varier le rapport $k$ de −2 à 2. Observe l’image du triangle pour $k=-1$, $k=0$ et $k=1$.
> prof: À −1 on retrouve la symétrie centrale. À zéro la figure se réduit au centre, cas dégénéré. À 1 la figure reste inchangée.
@animation
modele: homothetie | x=2 ; y=1
@fin
:::

::: etape 7 Déplacer sans tourner
On applique au triangle une translation de vecteur $(-3,2)$. Prévois l’image de $A(2,1)$. Les longueurs et les angles changent-ils ?
> prof: Le paramètre s va de 0 à 1. À la fin A devient (−1,3). Modifier dx et dy pour construire un deuxième exemple.
@animation
modele: translation | x=2 ; y=1 ; dx=-3 ; dy=2
@fin
:::
