---
id: guide-demarrage
titre: Bien démarrer
chapitre: Mode d'emploi
niveau: Tous niveaux
---

::: enonce Ce cours est un exemple
Chaque cours est un simple fichier texte. Ouvre l'éditeur (icône crayon en haut) pour voir la source de cette page et la modifier.
:::

::: etape 1 Avancer dans la correction
Appuie sur `Espace` ou `→` pour lancer l'écriture, continuer après une pause ou passer à l'étape suivante.
`←` revient à l'étape précédente, `P` met en pause, `F` termine l'étape d'un coup et `R` la rejoue.
:::

::: etape 2 Les pauses aux signes égal
L'écriture s'arrête juste avant chaque $=$, $\iff$ et $\implies$ des formules centrées :
$$
(a+b)^2 &= (a+b)(a+b) \\
        &= a^2 + ab + ba + b^2 \\
        &= a^2 + 2ab + b^2
$$
Tu peux aussi forcer une pause avec une ligne `@pause` ou `\pause` dans une formule.
@pause
Les réglages (roue dentée) permettent de choisir les signes qui déclenchent une pause.
:::

::: rappel Annotations
`D` active le stylo, `1` `2` `3` changent de couleur, `G` l'épaisseur, `H` le surligneur, `A` la flèche, `O` le cercle, `Q` le cadre, `L` le laser et `E` la gomme. `Échap` revient au pointeur. `Ctrl+Z` annule et `C` efface tes annotations. Tes tracés restent attachés à l'étape où tu les as faits.
:::

::: etape 3 Le brouillon
Le bouton **+** à côté de chaque étape (ou la touche `B`) ouvre une zone quadrillée pour développer une idée au stylet ou au clavier.
:::

::: etape 4 Tableaux de variations
Un tableau se décrit ligne par ligne entre `@tableau` et `@fin`. Chaque ligne apparaît à son tour, avec une pause entre deux lignes :
@tableau
x: -\infty ; -1 ; 1 ; +\infty
signe f'(x): + ; 0 ; - ; 0 ; +
variation f(x): b:-\infty ; h:2 ; b:-2 ; h:+\infty
@fin
Dans une ligne de variation, `h:` place la valeur en haut, `b:` en bas. Écris `b:-\infty || h:+\infty` pour une valeur interdite.
:::

::: etape 5 Courbes
Entre `@courbe` et `@fin`, la courbe se trace en direct :
@courbe
x: -3 ; 3
y: -2 ; 4
fonction: x^2 - 1 | \mathcal{C}_f
droite: x + 1
point: -1 ; 0 | A
@fin
Une ligne `escalier: u0 ; 4` construit les termes d'une suite $u_{n+1} = f(u_n)$.
:::

::: page Page de développement
hauteur: 260
Un bloc `page` réserve une zone quadrillée pour écrire au stylet. La touche `W` ouvre aussi une page blanche à tout moment.
:::

::: conclusion 6 Filmer
`M` passe en **mode caméra** : l'interface disparaît, il ne reste qu'une petite pastille. `S` allume le projecteur sur une zone et `Z` zoome sur le pointeur.
:::
