# Format des cours (`.tableau.md`)

Un cours est un fichier texte UTF-8. L'analyse est faite par `parseLesson` (`src/core/lesson.ts`), qui renvoie une structure typée et la liste des problèmes avec leur numéro de ligne. Exemples complets dans [`lessons/`](../lessons).

## En-tête

```
---
id: suites-rattrapage-2026-ex1
titre: Rattrapage 2026 — Exercice 1
chapitre: Suites numériques
niveau: 2ème Bac
---
```

Toutes les clés sont facultatives. `id` sert à retrouver les annotations d'un cours ; une ligne `# Titre` hors bloc remplace `titre` s'il est absent.

## Blocs

```
::: type [numéro] [titre]
contenu
:::
```

| Mot-clé | Rôle | Marge |
|---|---|---|
| `enonce` | énoncé, affiché en haut sans animation (un seul) | — |
| `question`, `exercice` | rappel d'une question | `Q1` |
| `etape`, `demonstration`, `preuve`, `application`, `activite` | étape de solution | `1.2` |
| `conclusion`, `bilan` | conclusion (encadré vert) | `1.4` ou `Bilan` |
| `note`, `remarque` | remarque | `Note` |
| `rappel`, `methode`, `definition`, `theoreme`, `propriete`, `exemple`, `astuce` | encadré de cours | nom du type |
| `page` | zone vide pour écrire à la main (`hauteur: 400` facultatif) | `Page` |

Le numéro est reconnu s'il contient un chiffre (8 caractères au plus). L'identifiant de l'étape (ancre des annotations) vient du type et du numéro, ou du titre : changer le texte d'une étape ne fait pas perdre ses annotations.

## Contenu

| Syntaxe | Effet |
|---|---|
| ligne vide | nouveau paragraphe |
| `- …` / `1. …` | liste à puces / numérotée |
| `**gras**`, `*italique*`, `==surligné==`, `` `code` `` | mise en forme |
| `$…$` | formule dans le texte |
| `$$ … $$` (sur ses propres lignes) | formule centrée ; `&` aligne, `\\` passe à la ligne |
| `@pause` (ligne seule ou dans le texte), `\pause` (dans une formule) | arrêt forcé |
| `> prof: …` | note privée du professeur (jamais affichée aux élèves) |

## Tableau de variations ou de signes

```
@tableau
x: -\infty ; 0 ; +\infty
signe f'(x): - ; 0 ; +
variation f(x): h:+\infty ; b:0 ; h:+\infty
@fin
```

- `x:` (ou `t:`) : au moins deux valeurs, séparées par `;`.
- `signe …:` : `n−1` signes (intervalles seuls), `2n−3` éléments (intervalles et valeurs intérieures) ou `2n−1` éléments ; `||` ou `d` = valeur interdite.
- `variation …:` : `n` valeurs préfixées par `h:`, `m:` ou `b:` ; valeur interdite : `b:-\infty || h:+\infty`.
- `pause` : arrêt entre deux lignes.

## Courbe

```
@courbe
x: -0.1 ; 0.8
y: -0.1 ; 0.8
repere: orthonorme
grille: oui
fonction: x - ln(2) + ln(1 + e^(-2x)) | \mathcal{C}_f
droite: x
point: 0 ; 0 | O
pause
escalier: ln(2) ; 3 | u
@fin
```

- Expressions « calculatrice » (pas de LaTeX) : `x`, nombres, `+ - * / ^`, parenthèses, `ln log exp sqrt abs sin cos tan arctan ent`, `e`, `pi`, multiplication implicite (`2x`).
- Options après `|` : étiquette LaTeX, couleur `1`/`2`/`3`, `pointillé`.
- `escalier: u0 ; n | nom` : construction des `n` premiers termes de `u_{n+1} = f(u_n)` avec la première `fonction`.

### Courbes de physique et de chimie

```
@courbe
x: 0 ; 5
y: 0 ; 7
axes: t\,(\text{ms}) ; u_C\,(\text{V})
fonction: 6(1 - e^(-x)) | u_C(t)
droite: 6 | E
tangente: 0 | 2
lecture: 1 | \tau | 0{,}63\,E
lecture: y = 3 | t_{1/2}
mesures: 0.5 2.4 ; 1.5 4.6 ; 2.5 5.5 | 3
@fin
```

- `axes: nom des x ; nom des y` : noms des axes en LaTeX, avec leur unité.
- `x: 10 ; 100000 | log` : abscisses en échelle logarithmique (diagramme de Bode), graduées en puissances de 10.
- `tangente: a` : tangente à la première fonction au point d'abscisse `a` (`tangente: a ; 2` pour la deuxième fonction). Options : couleur, étiquette.
- `asymptote: 2` ou `verticale: 2` : droite verticale x = 2 en pointillés (étiquette par défaut « x=2 » pour une asymptote).
- `lecture: 1 | \tau | 0{,}63\,E` : point de la courbe d'abscisse 1, projeté en pointillés sur les deux axes, avec l'étiquette de l'abscisse puis celle de l'ordonnée. `lecture: y = 3` cherche l'abscisse où la courbe vaut 3 (temps de demi-réaction, demi-vie, volume à l'équivalence…). `; 2` après la valeur : deuxième fonction.
- `mesures: x y ; x y ; …` : points expérimentaux (croix), révélés un à un. Options : couleur (3 par défaut), étiquette.

## Figure de géométrie

```
@figure
point: A(0 ; 0)
point: B(6 ; 0)
point: C(0 ; 4)
polygone: A B C
angle: B A C | droit
pause
milieu: I de [BC]
codage: [BI] [IC]
cercle: c de centre I passant par A | \mathcal{C}
@fin
```

La figure est décrite par sa construction : chaque point dépend des précédents, donc elle reste exacte. Elle se trace dans l'ordre des lignes (les traits à la règle, les cercles au compas), avec un arrêt à chaque `pause`. Le repère est orthonormé ; le cadre s'ajuste aux points et aux cercles.

- Points (nom en majuscule, chiffres et primes permis : `A`, `A1`, `A'`) :
  - `point: A(2 ; 3)` (ou `point: A = 2 ; 3`) — coordonnées « calculatrice » : `sqrt(2)`, `pi`… ;
  - `point: M sur c 40` (angle en degrés sur le cercle `c`) ou `point: M sur [AB] 0.3` (fraction du segment) ;
  - `milieu: I de [AB]` ; `projete: H de A sur (BC)` ;
  - `intersection: M de (AB) et (CD)`, ou `intersection: M N de (d) et c` (les deux points d'une droite et d'un cercle, ou de deux cercles) ; option `autre` pour garder seulement le second ;
  - `symetrique: A' de A par O` (symétrie centrale) ou `symetrique: A' de A par (d)` (symétrie axiale) ;
  - `rotation: B' de B autour de O 60` (angle en degrés, sens direct).
- Tracés : `segment: [AB] [BC]` ; `droite: (AB)` ; `demi-droite: [AB)` ; `polygone: A B C D` (ou `ABCD`) ;
  `cercle: c de centre O passant par A`, `de centre O rayon 3`, `de diametre [AB]` ou `circonscrit à ABC` ;
  `parallele: d à (BC) par A` ; `perpendiculaire: d à (BC) par A` ; `mediatrice: m de [AB]` ; `bissectrice: b de l'angle B A C`.
- Désignations : `(AB)` droite, `[AB]` segment, `[AB)` demi-droite. Un mot en minuscule (`d`, `c`, `m`) nomme l'objet créé pour le réutiliser plus loin (intersection, point sur…).
- Codages : `angle: B A C` (arc au sommet A ; options `droit`, `double`, `triple`, étiquette) ; `codage: [AI] [IB]` (longueurs égales ; `double`, `triple`) ; `longueur: [AB] | 5\text{ cm}`.
- Options après `|` : étiquette LaTeX (pour un point, elle remplace son nom), couleur `1` (craie), `2` (bleu, couleur par défaut des constructions), `3` (rouge), `pointillé`, `cache` (construction invisible, utile pour définir un point).
- Cadre et fond : `cadre: xmin ; xmax ; ymin ; ymax` (sinon automatique), `grille: oui`, `repere: oui` (axes gradués et grille). Au plus 120 éléments. Une ligne qui commence par `%` est ignorée.

## Circuit électrique

```
@circuit
boucle: G[E | E] - K - I[i] - R[R | u_R] - (C[C | u_C] // V)
@fin
```

```
@circuit
bascule: 1 | K
masse: oui
boucle: G[E | E] - R[R | u_R] - C[C | u_C | Y_1]
@fin
```

Le circuit s'écrit comme une boucle : `-` met les dipôles en série, `//` en dérivation (prioritaire sur `-`), les parenthèses regroupent. Le schéma est placé automatiquement : le premier dipôle sur le côté gauche (en général le générateur), le dernier sur le côté droit dès quatre éléments, les autres en haut ; les branches en dérivation s'empilent vers le bas, avec un nœud à chaque jonction. Le courant circule dans le sens des aiguilles d'une montre (il sort par la borne + du générateur, en haut).

- Dipôles : `G` générateur (ou `pile`), `GBF` générateur basse fréquence, `R` conducteur ohmique, `C` condensateur, `L` bobine, `K` interrupteur ouvert, `KF` interrupteur fermé, `D` diode, `DEL` diode électroluminescente (ou `led`), `X` lampe (ou `lampe`), `A` ampèremètre, `V` voltmètre, `M` moteur (ou `moteur`), `I` flèche de courant sur le fil.
- Entre crochets, après le code : le nom (LaTeX), puis après `|` la tension fléchée à côté du dipôle (convention récepteur, flèche opposée au courant ; convention générateur pour `G` et `GBF`). `A`, `V` et `I` n'ont qu'un nom.
- Troisième champ entre crochets : voie de l'oscilloscope branchée à l'entrée du dipôle, par exemple `C[C | u_C | Y_1]` (`C[C | | Y_1]` sans tension fléchée). `masse: oui` ajoute la masse sur le fil du bas.
- `bascule: 1 | K` (ou `bascule: 2`) : inverseur en haut à gauche pour la charge (position 1) et la décharge (position 2) d'un condensateur ou l'établissement et la rupture du courant dans une bobine. La branche de décharge relie le contact 2 au fil du bas ; la boucle doit commencer par le générateur.
- Une seule ligne `boucle:` par circuit, au plus 40 dipôles. Une ligne qui commence par `%` est ignorée.
- L'analyse et le dessin des circuits se chargent à la demande (ils ne pèsent pas sur l'ouverture de l'application) ; l'éditeur signale les erreurs comme pour les autres blocs.

## Schéma de mécanique

```
@mecanique
support: plan 30
solide: S
mouvement: monte
force: \vec{P} | poids
force: \vec{R} | reaction
pause
force: \vec{f} | frottement | 0.6
repere: x ; y
@fin
```

Le schéma est calculé à partir de la situation : le studio place le support, le solide et chaque force à son point d'application, dans la bonne direction. Les éléments se tracent dans l'ordre (support et solide d'abord, puis forces, vitesse et repère dans l'ordre des lignes), avec un arrêt à chaque `pause`.

- `support:` `sol`, `plan 30` (angle en degrés ; `| \beta` pour nommer l'angle, `\alpha` par défaut), `mur` (sol et mur, pour un ressort horizontal), `plafond` (ressort vertical ou pendule), `astre | T` (satellite), `aucun` (chute, projectile).
- `solide: S` (un pavé ; `solide: S | bille` pour une bille), `ressort: k` (entre le mur, le plafond ou le haut du plan et le solide), `fil: 30 | \theta` (pendule écarté de 30° de la verticale ; support `plafond` par défaut).
- `mouvement:` `droite`, `gauche`, `monte`, `descend`, `haut` ou `bas` : sens du mouvement (frottement opposé, vitesse, repère).
- `force: nom | type | longueur | couleur` : type `poids` (vertical vers le bas), `reaction` (normale au support, au contact), `frottement` (au contact, opposé au mouvement), `tension` (vers l'attache du fil ou du ressort ; `rappel` aussi), `poussee` (Archimède, vers le haut), `gravitation` (vers le centre de l'astre), ou un angle en degrés par rapport à l'horizontale. Longueur relative (1 par défaut), couleur 2 par défaut.
- `vitesse: \vec{v}` et `acceleration: \vec{a}` : au centre d'inertie, dans le sens du mouvement (accélération vers le centre pour un satellite). Options : longueur, couleur (3 par défaut).
- `repere: x ; y | O` : repère orthonormé lié au support (le long du plan incliné, vertical vers le bas pour un ressort suspendu).
- `trajectoire: v0 ; angle ; hauteur` : tir d'un projectile (g = 9,8 m/s²) avec repère, vecteur vitesse initiale, sommet S et portée P. `chrono: 10` ajoute les positions à intervalles de temps égaux (chronophotographie).
- `satellite: S | 3 | 40` : satellite sur son orbite circulaire (rayon relatif à celui de l'astre, position en degrés).
- Une ligne qui commence par `%` est ignorée.

## Animation pilotée

```
@animation
modele: ressort
k: 20 ; m: 0.5
@fin
```

Une animation associe une scène à une courbe et aux mesures correspondantes. Le point courant suit la grandeur choisie pour le modèle (temps, rayon, volume, abscisse, rang, nombre de succès, angle, rapport ou progression). Rien ne démarre seul : le professeur pilote au clavier (`J` lecture ou pause, `.` et `,` pas à pas, `U` ralenti, `0` retour au début), avec les boutons et curseurs qui apparaissent au survol de l'animation, ou depuis la fenêtre présentateur (rien de visible dans la vidéo). Les curseurs changent les paramètres en direct.

| Modèle | Phénomène | Paramètres (défaut) | Courbe |
| --- | --- | --- | --- |
| `droiteplan` | projection sur z = 0 | h de −2 à 2 cm, k entier de −2 à 2 | distance MH selon t |
| `cube` | coupe par x + y + z = sa | a de 2 à 6 cm | aire de section selon s |
| `sphere` | coupe horizontale | r de 1 à 8 cm (rayon de la sphère) | rayon de section selon l’altitude relative |
| `vecteurs` | produit scalaire | normes u et v de 1 à 5, inclinaison de 0 à 90° | produit selon l’angle θ |
| `pyramide` | section parallèle à la base carrée | a, h en cm (2 à 6) | aire en cm² selon la hauteur relative |
| `methane` | CH₄ tétraédrique | caméra seule | abscisse de H₁ en pm selon la rotation |
| `helice` | électron dans un champ uniforme | b en mT (1 à 5), v en Mm/s (1 à 4), w en Mm/s (−1 à 1) | x en mm selon t en ns |
| `mitose` | séparation des chromatides sœurs | aucun | ADN par cellule en unités C |
| `meiose` | séparation des homologues puis des chromatides | aucun | ADN par cellule en unités C |
| `croisement` | échiquier à un locus | `p1` 1, `p2` 1 | part des cases aa révélées sur quatre |
| `axone` | propagation du potentiel d’action | `x` 40 mm, `v` 20 m/s | potentiel à la sonde en mV |
| `coeur` | cycle du ventricule gauche, débit d’éjection maximal au premier tiers, remplissage rapide puis lent puis contraction de l’oreillette, paroi qui s’épaissit en systole | `fc` 75 bpm, `vtd` 120 mL, `vts` 50 mL | volume en mL |
| `complexe` | produit de z par un complexe de module r | `x` 2, `y` 1, `r` 1,5 | partie imaginaire du produit selon l’angle |
| `asymptotes` | hyperbole translatée | `a` 1, `b` 1 | écart absolu à l’asymptote horizontale |
| `ellipse` | demi-grand axe 5 | `b` 3 | distance au foyer gauche |
| `uniforme` | loi uniforme sur [0, 10] | `a` 2 | probabilité de a ≤ X ≤ x en % |
| `echantillon` | 100 épreuves de Bernoulli | `p` 0,5, `serie` 1 | fréquence de succès en % |
| `tangente` | polynôme et tangente, repère orthonormé si la courbe tient dans la hauteur, sinon axe des ordonnées gradué | `a` 0, `b` 1, `c` 0, `d` −1 | dérivée |
| `integrale` | aire algébrique | mêmes coefficients, `base` 0 | intégrale de base à x |
| `suite` | récurrence affine | `a` 0,5, `b` 1, `u0` 0 | termes de rang 0 à 10 |
| `binomiale` | dix essais indépendants | `p` 0,5 | probabilité cumulée en % |
| `rotation` | centre O | `x` 2, `y` 1 | ordonnée de A′ selon l’angle |
| `homothetie` | centre O | `x` 2, `y` 1 | ordonnée de A′ selon le rapport |
| `translation` | vecteur (dx, dy) | `x` 2, `y` 1, `dx` 2, `dy` 1 | ordonnée de A′ selon la progression |
| `thales` | triangle ABC, M = A + k·AB et N = A + k·AC, (MN) parallèle à (BC) ; k de −1 (papillon) à 1,5 | `c` (AB) 6, `b` (AC) 5, `A` 60° | longueur MN ; autre courbe AM/AB |
| `pythagore` | carré de côté a + b et quatre triangles rectangles ; trois translations sans chevauchement font passer de l’aire libre c² aux carrés a² et b² (étapes 0 à 3) | `a` 3, `b` 4 | aire libre, constante et égale à a² + b² |
| `alkashi` | triangle CAB d’angle γ en C de 20° à 160°, carrés construits sur les trois côtés | `a` 4, `b` 3 | écart c² − (a² + b²) = −2ab cos γ ; autre courbe c² |
| `inscrit` | cercle de rayon 4, corde AB vue du centre sous l’angle AOB, M parcourt le cercle de 0° à 360° | `w` (AOB) 100° | angle AMB en degrés, non défini quand M est en A ou B |
| `trigo` | cercle trigonométrique, projections cos θ et sin θ, tangente sur la droite x = 1 (dessinée tant que la valeur absolue de tan θ ne dépasse pas 1,5), θ de 0° à 360° | aucun | sin θ ; autres courbes cos θ et tan θ |
| `galton` | planche de n rangées de clous, la bille part à droite avec la probabilité p ; 300 billes reproductibles, effectifs théoriques N·P(X = k) et courbe de Gauss en pointillés | `n` 10 (entier, 2 à 12), `p` 0,5 | moyenne des cases d’arrivée, repère np ; autre courbe écart-type, repère σ = √(np(1 − p)) |
| `montecarlo` | 600 points uniformes dans le carré unité, quart de disque de rayon 1 | `serie` 1 (entier, 1 à 5) | estimation 4k/N de π |
| `atome` | hydrogène dans l’état 1s | aucun | probabilité cumulée en fonction du rayon en pm |
| `liaison` | rapprochement imposé de deux atomes H | `r0` 200 pm | énergie potentielle en kJ/mol |
| `cinetique` | réaction A → B du premier ordre | `c0` 80 mmol/L, `k` 0,3 s⁻¹ | concentration de A |
| `dilution` | ajout d’eau à une solution de HCl | `va` 20 mL, `ca` 50 mmol/L | concentration en fonction du volume ajouté |
| `dosage` | dosage de HCl par NaOH | mêmes paramètres et `cb` 50 mmol/L | pH en fonction du volume de base versé |
| `dosagefaible` | dosage d’un acide faible HA par la soude, pH exact (électroneutralité, Ke), phénolphtaléine | `Va` 20 mL, `Ca` 0,1 mol/L, `Cb` 0,1 mol/L, `pKa` 4,8 | pH selon V_B ; courbes dérivée dpH/dV et part de A⁻ |
| `osmose` | cellule végétale à l’équilibre dans l’eau pure, plongée à t = 0 dans une solution : loi de van ’t Hoff, paroi élastique, plasmolyse sous V₀ | `Ce` 600 mOsm/L, `Ci` 300 mOsm/L, `eps` 5 MPa | volume V/V₀ en % selon t en min ; pression de turgescence |
| `photosynthese` | production nette de dioxygène d’une plante aquatique selon l’éclairement (hyperbole non rectangulaire, θ = 0,7) moins la respiration | `Pmax` 20, `phi` 0,05, `Rd` 1 µmol/m²/s | production nette selon I, point de compensation I_c |
| `laplace` | fil horizontal dans un champ tournant | `I` 2 A, `B` 0,3 T, `L` 20 cm | composante Fz en mN selon θ |
| `rails` | barre mobile sur deux rails | `I` 2 A, `B` 0,3 T | déplacement en m selon t |
| `forcee` | oscillations forcées en régime permanent | `h` 1 kg/s, `f` 1 Hz | position en cm selon t |
| `resonance` | réponse en amplitude du même oscillateur | `h` 1 kg/s | amplitude en cm selon f |
| `rlc` | circuit RLC série sous 6 V efficaces | `R` 20 Ω, `L` 100 mH, `C` 100 µF | intensité efficace en mA selon f |
| `interferences` | superposition de deux ondes sinusoïdales | `phase` 0° | somme en cm à l’origine selon t |
| `champe` | électron dans un champ électrique uniforme vertical | `E` 3 kV/m, `v0` 2 Mm/s | y en mm selon t en ns |
| `champb` | électron dans un champ magnétique uniforme perpendiculaire à la page | `B` 6 mT, `v0` 2 Mm/s | y en mm selon t en ns |
| `serie` | deux résistances en série | `U` 6 V, `R1` 100 Ω, `R2` 200 Ω, `fermeture` 1 s | charge totale en mC |
| `derivation` | deux résistances en parallèle | mêmes paramètres que `serie` | charge totale en mC |
| `troisforces` | point de 1 kg soumis à trois forces constantes | `fx` 3 N, `fy` 4 N, `p` 8 N | norme de v(t) |
| `levier` | moments de deux charges verticales | `d` 0,8 m, `f1` 10 N, `f2` 8 N | somme des moments en N·m |
| `archimede` | immersion imposée d’un cube | `rho` 1000 kg/m³, `volume` 1 L, `m` 0,8 kg, `g` 10 m/s² | poussée en N |
| `plan` | solide sur plan incliné | `angle` 30°, `m` 1 kg, `mu` 0, `s0` 3 m, `g` 9,8 m/s² | s(t) |
| `poulie` | plan et contrepoids | comme `plan`, avec `m2` 1 kg | s(t) |
| `planressort` | ressort idéal sur plan sans frottement | `angle` 30°, `m` 1 kg, `k` 40 N/m, `s0` 4 m, `g` 9,8 m/s² | s(t) |
| `lorentz` | force de Lorentz F = q v ∧ B, la direction α de la vitesse est balayée de 0 à 360° | `q` 1 e, `B` 0,5 T, `v` 5 Mm/s | composante F_x selon α |
| `rayons` | trois électrons de vitesses différentes entrent dans un champ uniforme et décrivent des demi-cercles de rayons R = m v / (e B) | `B` 2 mT, `v1` 1,5, `v2` 3, `v3` 4,5 Mm/s | angle parcouru, identique pour les trois (même période) |
| `cyclotron` | proton accéléré entre deux dees, passage instantané dans l’intervalle, extraction au dernier demi-tour qui tient dans les dees | `B` 1 T, `U` 50 kV, `R` 20 cm | énergie cinétique en marches de qU, rayon |
| `solenoide` | champ d’un solénoïde fini : valeur exacte sur l’axe et lignes de champ calculées | `I` 2 A, `N` 500, `L` 20 cm, `R` 3 cm | B sur l’axe selon la position x de la sonde |
| `lenz` | aimant (dipôle) traversant une bobine plate à vitesse constante, inductance propre négligée | `v` 1 m/s, `pole` 1, `m` 2 A·m², `N` 400, `a` 2 cm, `R` 20 Ω | force électromotrice e(t), flux et courant |
| `refraction` | lois de Snell-Descartes, réflexion totale au-delà de l’angle limite, part réfléchie R de Fresnel en lumière non polarisée ; l’angle d’incidence est balayé de 0 à 89° | `n1` 1,5, `n2` 1 | angle de réfraction i₂ ; deuxième courbe R |
| `lentille` | lentille mince convergente dans les conditions de Gauss : rayons particuliers et image ; la position algébrique de l’objet est balayée de −50 à −1 cm, hauteurs dessinées × 2 | `f` 10 cm, `h` 3 cm | position de l’image OA′ |
| `kepler` | satellite de la Terre sur une ellipse (équation de Kepler), aire balayée pendant T/12, vitesse et force | `hp` 500 km, `ha` 35 800 km (altitudes du périgée et de l’apogée) | distance r(t) au centre de la Terre ; deuxième courbe v(t) |
| `atwood` | machine d’Atwood, fil idéal, poulie en disque homogène de masse `M` | `m1` 1 kg, `m2` 1,5 kg, `M` 0 kg, `g` 9,8 m/s² | descente x₂(t) de m₂ |
| `glissement` | plan qu’on incline lentement, frottements statique et de glissement | `m` 1 kg, `mus` 0,5, `muk` 0,4, `g` 9,8 m/s² | frottement f selon l’angle, angle limite tan α = μs |
| `demisphere` | solide lâché près du sommet d’une demi-sphère sans frottement | `R` 1,5 m, `theta0` 5°, `m` 0,5 kg, `g` 9,8 m/s² | réaction N(t), décollage pour cos θ = (2/3) cos θ₀ |
| `deuxmasses` | deux masses sur un rail sans frottement, ressort comprimé de `c` | `m1` 1 kg, `m2` 2 kg, `k` 20 N/m, `c` 1 m | allongement Δℓ(t) |
| `travail` | solide tiré par une force constante inclinée de β, de A à B (5 m) | `F` 10 N, `beta` 30°, `m` 2 kg, `mu` 0,2, `g` 9,8 m/s² | énergie cinétique, travaux de F et du frottement |
| `mru` | mouvement rectiligne uniforme | `x0` 0 m, `v0` 2 m/s, `duree` 6 s | x(t) |
| `mruv` | accélération constante | comme `mru`, avec `a` 1 m/s² | x(t) |
| `mcu` | deux tours à vitesse angulaire constante | `r` 2 m, `periode` 4 s | y(t) |
| `chutelibre` | lâcher sans frottement | `h` 10 m, `g` 9,8 m/s² | y(t) |
| `parabole` | balle sans frottement | `h` 0 m, `g` 9,8 m/s², `v0` 10 m/s, `angle` 45° | y(t), sommet |
| `ressort` | pendule élastique horizontal, amorti si `h` > 0 | `k` 20 N/m, `m` 0,5 kg, `x0` 5 cm, `h` 0 kg/s | x(t), période propre T₀ |
| `pendule` | pendule simple (grands angles compris) | `L` 1 m, `th0` 30°, `h` 0 s⁻¹ | θ(t), T₀ |
| `chute` | chute verticale avec frottement f = k·v, chronophotographie | `m` 0,1 kg, `k` 0,2 kg/s | v(t), vitesse limite, τ |
| `rc` | charge d'un condensateur (charges sur les armatures, courant) | `E` 6 V, `R` 1 kΩ, `C` 100 µF | u_C(t), E, τ = RC |
| `radioactivite` | décroissance d'un échantillon de 100 noyaux | `t12` 10 s | N(t), t½ |
| `onde` | onde progressive le long d'une corde, source S et point M | `lambda` 0,4 m, `v` 1 m/s, `A` 2 cm, `d` 0,6 m | y_M(t), retard τ = d/v |

- Paramètres : `nom: valeur` ou `nom = valeur`, séparés par `;` ou sur plusieurs lignes, ou sur la ligne du modèle : `modele: rc | R = 2 ; C = 470`. Chaque paramètre a un intervalle permis (l'éditeur le rappelle en cas d'erreur).
- `courbe: non` : la scène seule, sans la courbe.

### Caméra 3D

Les sept modèles des cours [Explorer l’espace](../lessons/espace.tableau.md) et [Géométrie dans l’espace](../lessons/geometrie-3d.tableau.md) acceptent `azimut` (−180 à 180°), `elevation` (−90 à 90°) et `zoom` (50 à 180 %, pas de 5). Exemple : `modele: pyramide | a=4 ; h=5 ; azimut=0 ; elevation=90 ; zoom=120`.

La projection est orthographique. Glisser sur la scène pour tourner, utiliser la molette ou le curseur pour zoomer. **Face** regarde vers +y et **Dessus** vers −z. **Vue initiale** rétablit le cadrage du cours sans modifier la progression. L’export JSON v1 conserve le cadrage courant. Les courbes et mesures restent dans le repère du modèle. Le cadrage automatique adapte l’échelle à chaque expérience.

- Sur la droite, M = (t, 0, h + kt) pour −3 ≤ t ≤ 3. H = (t, 0, 0). **Distance minimale** amène à l’intersection si k ≠ 0. Si k = 0, la distance est constante et le lecteur choisit t = 0.
- Dans le cube [0,a]³, s varie de 0 à 3. N compte les sommets de la section. Les boutons du tableau et du présentateur placent le plan exactement aux positions 1, 1,5 et 2.
- Dans la sphère de rayon R, l’altitude du plan est sR/100 avec −100 ≤ s ≤ 100. La distance d au centre est sa valeur absolue. Le rayon du cercle vaut √(R² − d²).
- Le premier vecteur suit l’axe x. Le plan des vecteurs est incliné de β autour de x. La projection signée du second vecteur vaut v cos θ et le produit scalaire uv cos θ.
- Pour la pyramide droite, à s % de la hauteur depuis la base, le côté vaut a(1 − s/100). L’aire varie comme son carré.
- Dans le méthane, CH vaut 109 pm et l’angle HCH vaut arccos(−1/3). θ fait tourner la molécule autour de la liaison verticale. Les tailles des sphères sont schématiques.
- Pour un électron non relativiste dans B dirigé suivant +z, v et w sont les composantes perpendiculaire et parallèle de la vitesse initiale. Avec ω = |e|B/m, le rayon vaut v/ω, la période T = 2π/ω et le pas signé wT. La scène suit deux tours, à partir de x = R, y = z = 0.

### Simulation libre en 2D

Dans **Éditer → Simulations → Créer par formules**, colle le bloc fourni par l’IA avec ou sans les lignes `@animation` et `@fin`. Clique sur **Actualiser l’aperçu**, manipule les curseurs puis choisis **Insérer une étape**. [Quatre activités complètes](../lessons/libre.tableau.md) illustrent les possibilités.

```text
@animation
modele: libre
titre: Bras tournant
duree: 4
param: r ; 1 ; 5 ; 0.5 ; 2 ; m
point: O ; 0 ; 0
cercle: O ; r
relation: angle ; pi*t/2
liaison: A ; O ; r ; angle
mesure: h ; ya ; m
repere: 1
@fin
```

À une seconde, A est à la verticale de O et h vaut r. La liaison impose la distance et l’angle. Le moteur évalue les équations explicites à chaque instant. Il ne déduit pas les lois physiques et ne vérifie pas l’homogénéité des unités.

| Directive | Signification |
| --- | --- |
| `modele: libre`, `duree: secondes` | Obligatoires. Durée de 0,1 à 120 s. |
| `titre: texte` | Facultatif, 70 caractères maximum, commencer par une lettre. |
| `param: nom ; min ; max ; pas ; initial ; unité` | Jusqu’à 6 curseurs. Pas minimal 0,0001. Valeur initiale alignée sur le pas à partir du minimum. Unité facultative. |
| `relation: nom ; formule` | Résultat intermédiaire utilisable dans les lignes suivantes. |
| `point: P ; formule x ; formule y` | Un à dix points, chacun identifié par une majuscule. P rend disponibles xp et yp. Une coordonnée égale au nom d’un paramètre rend le point déplaçable au départ. |
| `liaison: B ; A ; longueur ; angle` | Crée B depuis A dans le sens trigonométrique, angle en radians, longueur positive ou nulle. |
| `segment: A ; B`, `vecteur: A ; B`, `cercle: O ; rayon` | Relie deux points, trace une flèche ou dessine un cercle de rayon positif ou nul. |
| `ligne: x1 ; y1 ; x2 ; y2 ; …`, `legende: R ; x ; y` | En 2D, relie de 2 à 20 couples de coordonnées sans afficher de points, ou place une légende de 1 à 6 lettres latines sans accents. Les coordonnées acceptent les formules. |
| `trace: P` | Dessine la trajectoire de P depuis le départ, avec au plus 100 segments. Une trajectoire par scène. |
| `mesure: nom ; formule ; unité` | Une seule mesure obligatoire, affichée et tracée. Unité facultative. `courbe: non` masque le graphique. |
| `variable: symbole ; début ; fin ; libellé ; discret ou unité` | Remplace `duree` quand la grandeur qui varie n'est pas le temps (en mathématiques surtout) : `t` va de début à fin, le graphique et la lecture affichent le symbole (`x`, `n`, `h`, `\theta`…). Le cinquième champ est facultatif : `discret` fait avancer `t` d'entier en entier (100 valeurs au plus) et trace des points, pour les suites ; une unité (`°`, `min`…) s'affiche après la valeur. |
| `notation: texte KaTeX` ou `notation: nom ; texte KaTeX` | Notation affichée à la place d'un nom : celle de la mesure (lecture et graphique), par exemple `\ln x`, `u_n`, `\lvert z \rvert` ou `\mathrm{Im}(z)`, ou celle d'un curseur déjà déclaré, par exemple `notation: eps ; \varepsilon`. 40 caractères au plus, sans `$`. |
| `repere: secondes` | Instant (ou valeur de la variable) du bouton de saut et pause automatique. Accepte un temps fixe ou une expression des paramètres déjà déclarés, par exemple `repere: 1/(4*f)` pour le premier quart de période. Le résultat doit rester entre 0 et la durée incluse. Les relations, les coordonnées et t sont exclus. |

Déclarer les noms avant usage. Utiliser 1 à 10 lettres minuscules, sans réutiliser `t` (temps, ou variable déclarée par `variable`), `pi`, `e`, les coordonnées ou les fonctions. Opérations `+ - * / ^`, parenthèses et fonctions `sin cos tan atan arctan sqrt abs exp ln log ent`. Écrire les produits explicitement. Les unités sont de courts libellés, par exemple `m/s²`. Aucun script externe ou JavaScript.

Maximum de 40 lignes utiles de 240 caractères chacune. Les valeurs calculées doivent rester finies et de valeur absolue au plus un million. Studio vérifie 101 instants et le repère à chaque réglage. Cet échantillonnage ne garantit pas la validité entre deux instants. Une valeur indéfinie à la lecture est signalée au tableau.

### Atelier visuel 3D

Ouvrir [Trois figures à manipuler](../lessons/atelier-3d.tableau.md) ou partir du tableau avec **Géométrie → Atelier 3D**. Pour construire un tétraèdre sans formule, procéder ainsi.

1. En vue **Dessus**, placer trois points A, B et C non alignés puis un quatrième point D. Régler la coordonnée z de D avec le curseur ou les boutons − et +.
2. Choisir **Tétraèdre** puis toucher A, B, C et D sur la grille ou dans la liste. Les boutons des points permettent de sélectionner deux sommets superposés à l’écran.
3. Choisir **Oblique** ou **Tourner**. Revenir à **Point** pour tirer un sommet ou une arête. Un déplacement de l’objet entraîne les points partagés avec les autres objets. **Face** agit sur x et z. Les autres vues agissent sur x et y à hauteur constante.
4. **Annuler** et **Rétablir** parcourent les modifications de la séance. Retirer un point supprime les objets qui en dépendent. **Vue seule** masque la grille et les outils pour filmer. Utiliser **Modifier** pour les retrouver.
5. **Ajouter au cours** crée une étape en fin du cours ouvert. Au survol de la figure sauvegardée, **Modifier la figure** permet de la rouvrir et **Enregistrer** remplace le bloc en place. Sauvegarder avant de changer de cours.

La barre **Mesurer** suit une sélection à la fois, y compris en **Vue seule**. Choisir l’outil puis toucher les points dans l’ordre indiqué. Les calculs utilisent les coordonnées dans l’espace, indépendamment de la caméra.

| Outil | Sélection | Résultat |
| --- | --- | --- |
| Distance | A, B | Longueur AB |
| Angle | A, B, C | Angle ABC en degrés, de 0 à 180°, de sommet B |
| Aire | A, B, C | Aire du triangle ABC |
| Volume | A, B, C, D | Aire de ABC, hauteur de D et volume du tétraèdre |
| Projeté sur droite ou sur plan | Point à projeter puis deux ou trois points | Pied de la perpendiculaire et distance |
| Deux droites ou Droite et plan | Deux points puis deux ou trois autres | Intersection unique et distance depuis le premier point |

Les longueurs sont en unités de la grille, les aires en unités carrées et les volumes en unités cubes. Les valeurs affichées sont arrondies à trois décimales. Un projeté ou une intersection réserve une place parmi les dix points. Une construction impossible conserve la dernière position valide. Choisir **Sans mesure** pour libérer les points. Dans le cours et le JSON, les coordonnées et la valeur principale sont fixées à l’enregistrement. **Modifier la figure** réactive le calcul pendant les gestes. La limite de 40 lignes du modèle libre inclut les segments de mesure générés.

Une figure accepte dix points et vingt-quatre objets. Les coordonnées vont de −5 à 5 par quarts d’unité. Les objets disponibles sont le segment, la droite, le vecteur, le plan, le tétraèdre, le pavé droit (deux sommets opposés) et la sphère (centre puis point de surface).

L’atelier produit un bloc de simulation libre 3D avec coordonnées fixes et sans courbe. L’export JSON v2 reste disponible. Le bouton de modification visuelle est réservé aux blocs dont l’atelier peut reconstituer exactement la description. Pour les constructions par formules, utiliser l’éditeur de cours.

### Simulation libre en 3D

Dans **Créer par formules**, ouvre **Brouillon 3D**. Les deux brouillons conservent leur texte tant que la fenêtre reste ouverte. Le collage d’un bloc complet fonctionne dans les deux brouillons. [Quatre constructions commentées](../lessons/constructions-3d.tableau.md) montrent le volume d’un tétraèdre, la traversée d’un plan, une sphère circonscrite et une hélice.

```text
@animation
modele: libre
espace: 4.5 ; -32 ; 26 ; 100
titre: Volume du tétraèdre
duree: 4
param: v ; 0 ; 1 ; 0.1 ; 1 ; cm/s
point: A ; -2 ; -1 ; -1
point: B ; 2 ; -1 ; -1
point: C ; -2 ; 2 ; -1
point: D ; xa ; ya ; za+1+v*t
tetraedre: A ; B ; C ; D
mesure: volume ; (xb-xa)*(yc-ya)*(zd-za)/6 ; cm³
repere: 2
@fin
```

La directive `espace: rayon` active la 3D et fixe le cadrage autour de (0,0,0). Choisir un rayon entre 0,001 et 1 000 000 couvrant le mouvement. La forme longue `espace: rayon ; azimut ; elevation ; zoom` fixe aussi la caméra initiale. Les angles de caméra sont en degrés entiers, le zoom en pourcentage par pas de 5, avec les bornes de **Caméra 3D**. Ces trois noms sont réservés. La rotation de la vue laisse les calculs inchangés. Pour déplacer un point, utiliser les curseurs ou la lecture. Le glissement sur la scène tourne la caméra.

| Directive | Construction |
|---|---|
| `point: A ; x ; y ; z` | Trois expressions définissent xa, ya, za. |
| `segment: A ; B`, `vecteur: A ; B`, `trace: A` | Segment, flèche ou trajectoire en coordonnées 3D. |
| `droite: A ; B` | Portion de la droite passant par deux points distincts. |
| `plan: A ; B ; C` | Portion de plan passant par trois points non alignés. |
| `tetraedre: A ; B ; C ; D` | Six arêtes reliant quatre points non coplanaires. |
| `pave: A ; B` | Pavé droit parallèle aux axes. Les sommets opposés diffèrent sur chaque axe. |
| `sphere: O ; rayon` | Contour et équateur de la sphère de centre O. Rayon strictement positif. |

Le temps, les paramètres, les relations, la mesure et les limites du modèle 2D restent applicables. Les constructions doivent rester définies durant la lecture. Les directives `liaison` et `cercle` sont réservées à la 2D. L’export JSON v2 conserve aussi la caméra courante. Un lecteur doit comprendre la directive `espace` pour rejouer ces fichiers.

### Calculs géométriques automatiques

Dans une simulation libre avec `espace`, les calculs suivent les positions à chaque instant, indépendamment de la caméra. Les lettres désignent des points déclarés plus haut. [Cinq exercices](../lessons/calculs-3d.tableau.md) illustrent les commandes.

| Directive | Résultat |
|---|---|
| `projection: H ; M ; A ; B` | Projeté orthogonal de M sur la droite AB. Ajouter `; C` pour le plan ABC. |
| `intersection: I ; A ; B ; C ; D` | Point commun aux droites AB et CD. Ajouter `; E` pour l’intersection de AB et du plan CDE. |
| `distance: d ; M ; A` | Longueur MA. Ajouter `; B` pour la distance à la droite AB, puis `; C` pour la distance au plan ABC. |
| `angle: alpha ; A ; B ; C` | Angle non orienté ABC, sommet B, de 0 à 180 degrés. Pour les fonctions trigonométriques, utiliser `alpha*pi/180`. |
| `section: aire ; A ; B ; C ; sphere ; O` | Coupe par le plan ABC de la sphère de centre O, avec calcul de l’aire du disque. |
| `section: aire ; A ; B ; C ; pave ; P ; Q` | Coupe du pavé de sommets opposés P et Q, avec calcul de l’aire du polygone. |
| `section: aire ; A ; B ; C ; tetraedre ; P ; Q ; R ; S` | Coupe du tétraèdre PQRS et aire du polygone. |
| `masquer: A ; B ; C` | Masque les points et leurs noms, tout en conservant les constructions qui les utilisent. |

Les points calculés donnent accès à leurs coordonnées (par exemple `xh`, `yh`, `zh`). Utiliser les résultats numériques dans une formule telle que `mesure: surface ; aire ; cm²`. Les droites et plans sont infinis pour le calcul. Les directives `droite` et `plan` servent à les afficher. Une intersection sans point unique, des directions nulles ou un plan indéterminé rendent le réglage invalide. Les mêmes limites d’échantillonnage que pour les formules s’appliquent.

Pour une section, déclarer le solide au préalable avec exactement les mêmes points dans le même ordre. Une coupe vide, ponctuelle ou réduite à une arête a une aire nulle. La figure distingue les contacts par un point ou un segment. Deux sphères de même centre doivent employer des noms de points distincts.

**Sciences naturelles.** Ouvrir [Du chromosome au cœur](../lessons/svt.tableau.md). Les modèles schématiques illustrent des relations de cours. Le curseur en pourcentage indique la progression de la scène.

- Les divisions partent d’une cellule diploïde à une paire d’homologues, après réplication, sans enjambement représenté. Une couleur par homologue, un trait par chromatide, un point au centromère. C désigne la quantité d’ADN d’un lot haploïde non répliqué. Le palier change quand les cellules sont séparées. En méiose, comparer 45 % et 90 %. Ces positions sont des repères pédagogiques sans durée biologique associée.
- Dans l’échiquier, `p1` et `p2` indiquent chacun un nombre entier de copies de A, de 0 (aa) à 2 (AA). Les gamètes du premier parent sont en colonnes. Chaque case vaut un quart, sous les hypothèses de ségrégation mendélienne et de fécondation aléatoire. Pₖ est la contribution des k premières cases, lues ligne par ligne. Seul le tableau complet donne la distribution finale.
- Tirer la sonde au départ pour modifier `x` de 10 à 80 mm. La vitesse `v` varie de 10 à 40 m/s. Après un délai x/v en ms, le profil simplifié passe de −70 à +30 mV en 0,8 ms puis à −80 mV en 1,2 ms avant de revenir au repos en 1,5 ms. Les segments montrent les zones au-dessus et en dessous du repos. Le modèle suppose une conduction uniforme.
- Le ventricule gauche se contracte à volume constant jusqu’à 8 %, éjecte jusqu’à 40 %, se relâche à volume constant jusqu’à 50 % puis se remplit. Les phases ont des proportions fixes et les variations de volume sont linéaires. Les flèches indiquent les flux et les barres les valves fermées. Régler `fc` de 50 à 120 battements/min, `vtd` de 100 à 150 mL et `vts` de 30 à 80 mL. Le débit en L/min vaut fc × (vtd − vts) / 1000. La durée affichée correspond à un cycle de 60/fc secondes.

**Physique avancée.** Ouvrir [De la force de Laplace aux interférences](../lessons/physique-avancee.tableau.md). Revenir au début avec la touche `0` pour manipuler les points au stylet. Les curseurs restent disponibles pendant la lecture.

- `laplace` utilise un fil orienté vers la droite et un champ B(cos θ, sin θ, 0). La force est perpendiculaire au tableau. En unités SI, Fz = I × L × B × sin θ. Le courant signé varie de −4 à 4 A en tirant le point sous le fil. B va de −0,5 à 0,5 T et L de 10 à 30 cm. Le signe de B inverse la direction de référence. La courbe décrit une succession d’orientations du champ de 0 à 360°. **Masquer les forces** cache aussi cette courbe.
- `rails` conserve les mêmes plages de courant et de champ. Ici, B positif sort du tableau et I positif monte dans la barre. Sa longueur vaut 0,2 m et sa masse 0,2 kg. Le courant est imposé, sans frottement ni effet de bord. La barre part du repos au milieu de rails de 1 m et x = I L B t²/(2m). Le dessin est à l’échelle (une unité pour 5 cm, la même pour l’écart des rails et pour le déplacement). L’animation s’arrête quand la barre atteint une butée, à 45 cm de son départ, au plus tard après 5 s, et le repère « Bout des rails » y conduit. Tirer verticalement la pointe du courant pour l’inverser.
- `forcee` et `resonance` utilisent une masse de 0,5 kg, un ressort de 20 N/m et une excitation de 0,4 cos(2πft) N. Le point sous le ressort règle l’amortissement visqueux h entre 1 et 4 kg/s. En régime permanent, pour ω = 2πf, l’amplitude en mètres est 0,4 / √((20 − 0,5ω²)² + (hω)²). Le retard de phase est compté positivement. Pour étudier le régime libre amorti, utiliser `ressort` à l’étape 3.
- `forcee` montre cinq secondes à fréquence fixe de 0,2 à 2 Hz. `resonance` balaie les fréquences de 0 à 2 Hz et place la masse à son élongation maximale. Le segment 2A représente la course totale. Le maximum d’amplitude se trouve à √(40 − 2h²)/(2π) Hz dans cette plage de h. La fréquence propre reste √40/(2π) Hz.
- `rlc` balaie de 0 à 120 Hz. Tirer le point sous le montage pour régler R de 10 à 60 Ω. L varie de 50 à 200 mH et C de 50 à 200 µF. La barre I indique l’intensité efficace. Le courant est nul en régime permanent à fréquence nulle. Son maximum vaut 6/R ampères à 1/(2π√(LC)) Hz, avec L et C en unités SI. La résistance inclut toutes les pertes ohmiques.
- `interferences` superpose deux ondes de même sens, même fréquence (1 Hz) et même amplitude (1 cm). La piste règle le déphasage de 0 à 360°. Les deux premières lignes représentent les contributions et la troisième leur somme, chacune sur sa propre ligne d’équilibre. L’amplitude résultante vaut 2|cos(φ/2)| cm. Le graphique suit le bord gauche pendant trois secondes.

**Cours de 7e.** Ouvrir [Cinq expériences de mathématiques](../lessons/maths-7e.tableau.md) ou rechercher « 7e » dans la bibliothèque. La touche `0` ramène au début de l’axe pour déplacer les points au stylet. Pendant la lecture, utiliser les curseurs ou cliquer sur le graphique pour choisir la progression. Les angles sont exprimés en degrés.

- `complexe` fait tourner z = x + iy en le multipliant par r(cos θ + i sin θ). Déplacer z dans le carré [−3, 3]² et régler r entre 0,5 et 2. Le cercle décrit le lieu du produit. Quand z est nul, le produit reste à l’origine.
- `asymptotes` utilise f(x) = b + 1/(x − a). Déplacer C(a, b) dans [−2, 2]². Les deux abscisses a ± d se rapprochent du pôle sans l’atteindre, avec d = 4^(1 − 2s) pour s de 0 à 1. La courbe de droite est celle de 1/d selon s. Le dessin est limité à 0,25 ≤ d ≤ 4.
- `ellipse` montre M(5 cos θ, b sin θ). Tirer le sommet supérieur pour régler b de 1 à 5. Les foyers sont en (±√(25 − b²), 0). Pour b = 5, ils se confondent au centre du cercle.
- `uniforme` permet de tirer la borne a de 0 à 9. La borne x parcourt [0, 10]. La hauteur du rectangle représente la densité 0,1. La surface colorée est nulle quand x < a, puis vaut (x − a)/10.
- `echantillon` révèle les essais par lignes de gauche à droite. Tirer le point sous la grille pour régler p de 0 à 1. S (`serie`, entier de 1 à 10) sélectionne une suite pseudo-aléatoire reproductible. À série constante, un essai réussit si le même tirage uniforme est inférieur à p. La fréquence est définie à partir de n = 1. Le trait horizontal indique la probabilité théorique. Les séries sont des illustrations de la fluctuation d’échantillonnage.

**Mathématiques interactives.** Ouvrir [Sept expériences de mathématiques](../lessons/mathematiques.tableau.md). La touche `0` revient à la première valeur de l’axe, parfois négative.

- Pour f(x) = ax³ + bx² + cx + d, faire glisser le stylet sur la figure entre −2 et 2. Les bornes des coefficients en valeur absolue sont 2 pour a et b, 3 pour c et 4 pour d. La pente et l’intégrale sont calculées par dérivation et primitive. Les zones colorées indiquent les contributions signées en tenant compte du sens du parcours depuis `base` (−2 à 2).
- Pour la suite uₙ₊₁ = a uₙ + b, régler a entre −0,9 et 0,9, b entre −2 et 2 et u₀ entre −5 et 5. L’escalier rejoint progressivement le point fixe de coordonnée b/(1−a). Les touches `.` et `,` avancent et reculent d’un rang, ou d’un succès pour la loi binomiale.
- Chaque barre représente P(X = k) pour dix essais de même probabilité p entre 0 et 1. Le graphique cumule les probabilités jusqu’à k inclus. La hauteur maximale des barres s’ajuste à p.
- Déplacer A au départ (x et y entre −3 et 3). La rotation parcourt 0 à 360° dans le sens direct. Le rapport de l’homothétie va de −2 à 2, avec réduction au centre à zéro. La translation suit s(dx, dy) pour s de 0 à 1 et des composantes de −4 à 4.

**Chimie interactive.** Ouvrir [De l’atome au dosage](../lessons/chimie.tableau.md). Sur les représentations en fonction du rayon ou du volume, la lecture normale parcourt l’axe en dix secondes. La vitesse de lecture est un réglage de présentation. Chaque repère peut être atteint directement ou par pause automatique.

- `atome` parcourt les rayons de 0 à 300 pm. Les anneaux schématisent en coupe les frontières de couches sphériques équiprobables. Le point mobile sert à mesurer le rayon. Au rayon de Bohr (52,92 pm), la probabilité cumulée vaut environ 32,33 %. Cette expérience constitue un approfondissement quantique.
- `liaison` impose une distance décroissante de `r0` (100 à 250 pm) à 45 pm pendant huit secondes de démonstration. Tirer le noyau droit pour changer le départ. Le potentiel de Morse approché a son minimum à 74,14 pm et vaut alors −458 kJ/mol relativement à deux atomes séparés. Les points figurent les deux électrons du doublet de manière schématique. Le parcours ne simule pas la cinétique de formation de H₂.
- `cinetique` suppose un volume constant et une réaction irréversible A → B avec B initialement absent. Les deux barres mesurent les concentrations. Tirer le sommet de A pour régler `c0` entre 20 et 100 mmol/L. La vitesse vaut k[A] avec `k` entre 0,1 et 1 s⁻¹. La demi-réaction est atteinte à ln(2)/k.
- `dilution` et `dosage` supposent des solutions idéales à 25 °C, des volumes additifs et une dissociation complète. Le calcul du pH inclut l’autoprotolyse de l’eau. Régler le volume initial de 10 à 30 mL en tirant le bord droit du liquide. Les concentrations initiales vont de 25 à 100 mmol/L. Les couleurs indiquent les régimes chimiques. La verrerie et les gouttes sont schématiques.
- Pour la dilution, le nombre de points reste fixe pendant l’ajout d’eau. La quantité de soluté est conservée. Pour le dosage, le volume maximal est deux fois le volume équivalent. Le bouton **Équivalence** place la mesure à V = ca × va / cb. Le pH de 7 à ce repère est propre au cas acide fort et base forte à 25 °C.

**Champs et circuits.** Ouvrir [le cours d’exemple](../lessons/electricite.tableau.md) dans Studio. À t = 0, les poignées fonctionnent à la souris et au stylet en mode Manipuler.

- L’électron part vers la droite dans un champ unique, sans gravité ni collisions. Une seconde de lecture à vitesse normale représente 1 ns. Une vitesse de 1 Mm/s représente 1 million de m/s. Faire glisser la pointe de la vitesse horizontalement pour régler `v0` de 1 à 4 Mm/s. Faire glisser l’électron verticalement pour faire varier le champ de −6 à +6. Les flèches ont des échelles distinctes pour la vitesse, le champ et la force.
- Avec `champe`, le champ positif pointe vers le haut, de l’armature positive (en bas) vers l’armature négative (en haut). La force électrique sur l’électron est opposée au champ. Les projections montrent la vitesse horizontale constante et la vitesse verticale variable.
- Avec `champb`, les points indiquent un champ sortant et les croix un champ entrant. La force est perpendiculaire à la vitesse. Les projections montrent les composantes de la force. À champ nul, l’électron suit une droite dans les deux modèles.
- Les circuits supposent une source idéale de 1 à 12 V. Faire glisser les contacts colorés horizontalement pour régler les résistances entre 50 et 300 Ω. Choisir la fermeture entre 0 et 4 s. Les flèches indiquent le sens conventionnel du courant. Chaque passage du point mobile sur le fil à droite d’une résistance représente 40 mC transférés dans cette branche. La courbe donne la charge débitée par la source. Sa pente est l’intensité totale. Changer un réglage recalcule toute l’expérience depuis t = 0.

Le curseur Temps et le glissement horizontal sur la courbe mettent en pause à l’instant choisi. Pour la parabole, « Sommet » place la balle au maximum de y. Le présentateur dispose aussi du curseur et du bouton. Les points successifs sont espacés à temps égal. Les flèches indiquent les directions avec des échelles graphiques propres à chaque expérience. La verticale est orientée vers le haut pour les deux nouveaux modèles sans frottement. Voir [la démonstration](../lessons/cinematique.tableau.md).

### Manipulation et comparaison

Avec le pointeur, revenir à zéro (touche 0) puis faire glisser le centre du solide ou le sommet du plan. On peut aussi tirer le ressort horizontal et écarter le pendule simple vers la droite. Les curseurs permettent les mêmes réglages. « Masquer les forces » cache les vecteurs et leurs mesures pour les trois plans. « Conserver cet essai » superpose la courbe de référence en pointillés, avec les anciennes valeurs des paramètres modifiés. Les deux courbes partagent les mêmes axes. La lecture du nouvel essai s’arrête à sa propre durée. Le présentateur peut commander ces deux options. La comparaison est temporaire et l’export garde uniquement l’essai courant.

[Exemples de plans inclinés](../lessons/plans-inclines.tableau.md). Départ au repos. La position s croît le long du plan vers le haut, depuis le pied. Les flèches représentent les forces sur le solide du plan avec une échelle commune par essai. N est la réaction normale. Les composantes f_s et F_s sont signées selon cet axe.

- Plan et poulie utilisent le même coefficient μ en adhérence et en glissement. Le frottement compense l’effort tangent au repos jusqu’à μN. La poulie et le fil inextensible sont idéaux. Quand s augmente, la masse suspendue descend. L’observation se termine entre les repères 0,5 et 5,5 m au premier atteint ou après 20 s, et dure 4 s à l’équilibre. Aucun choc simulé.
- Le ressort est fixé en s = 6 m, de longueur naturelle 2,5 m. Deux périodes sans amortissement. L’équilibre est en s = 3,5 − mg sin(α)/k.

### Forces, moments et énergie

[Ouvrir le cours de démonstration](../lessons/forces-energie.tableau.md). Dans le tableau ou le présentateur, « Pause auto » arrête la lecture au prochain passage par le repère (sommet, équilibre du levier ou immersion totale). Relancer la lecture pour continuer. La commande reste active lors d’un nouvel essai. Le bouton portant le nom du repère permet d’y aller directement.

- `troisforces` représente un point matériel initialement au repos. Les deux forces imposées sont T = (−3, 4) N et P = (0, −p) N. À t = 0, saisir la pointe de F pour ajuster ses deux composantes. « Projections » affiche la décomposition de F. Une résultante non nulle accélère le point pendant une seconde.
- `levier` maintient la barre horizontale pour mesurer les moments des deux charges autour de O. La charge de gauche se place à la distance d du pivot (modifiable par glissement à t = 0). La distance de droite augmente de 0 à 2 m à 0,5 m/s. Le moment positif est antihoraire. La courbe donne f1 × d − f2 × d₂. La réaction du pivot et le couple de maintien ne sont pas dessinés.
- `archimede` impose une descente uniforme sans traînée dans un liquide homogène à niveau fixe. Le volume déplacé augmente pendant 4 s puis reste constant pendant 2 s. La poussée vaut ρgVᵢ avec Vᵢ en m³. Le tableau indique les volumes en litres. L’indicateur Fₘ à droite représente la force de maintien, positive vers le haut. Ce modèle ne prédit pas la trajectoire libre du cube.
- Pour les trois plans inclinés, « Projections » décompose le poids selon la pente et sa normale. Le bouton « Courbe » passe de la position à l’énergie cinétique, potentielle puis mécanique. La référence suit le choix du graphe. L’énergie potentielle de pesanteur du solide est nulle au pied du plan. Le contrepoids est inclus avec une origine à s = 6 m. Pour le ressort, l’énergie potentielle comprend également le terme élastique. Le frottement diminue l’énergie mécanique lors du glissement.

Les options d’affichage et de pause restent locales à la démonstration. L’export conserve les paramètres nécessaires pour rejouer les mouvements.

### Export pour un futur lecteur mobile

« Exporter » enregistre les paramètres courants d’une seule animation dans un fichier `.simulation.json`. Le lecteur doit disposer du modèle correspondant. Il reprend en pause au début de l’axe (`axis.min` ou 0 si absent). Le fichier exclut les notes, les annotations, la vidéo et le code exécutable. Aucune transmission réseau.

```json
{"format":"el-delil.simulation","version":1,"model":"parabole","params":{"h":0,"g":10,"v0":10,"angle":30},"courbe":true}
```

Le format version 1 reste inchangé pour les modèles prédéfinis. Les simulations libres utilisent la version 2 avec `format` égal à `el-delil.simulation`, `model` égal à `libre` et `source` contenant les directives du modèle avec les valeurs courantes. Studio relit ces directives avec les mêmes contrôles que lors du collage. Les lecteurs limités à la version 1 ne peuvent pas lire cette variante.

Pour la version 1, les clés et unités des paramètres suivent le modèle ci-dessus. Chaque paramètre est obligatoire, même à sa valeur par défaut. Le lecteur de référence `decodeSimulation` dans `src/core/simulation-file.ts` vérifie version, modèle, ensemble des paramètres et bornes. Toute évolution incompatible de ces conventions demandera une nouvelle version. Dans **Éditer → Simulations → Importer**, choisir un fichier JSON de 64 Ko maximum. Studio valide le fichier localement puis affiche un aperçu réglable. **Insérer une étape** écrit un bloc `@animation` avec les paramètres courants et conserve `courbe: non` si la courbe était masquée à l’export. La position de lecture et les essais de comparaison restent temporaires. L’intégration mobile reste à développer.

## Chimie

```
@chimie
avancement: 2 H2O2 -> 2 H2O + O2
initial: 0.02 ; 0 ; 0
pause
ph: 4.8 | CH3COOH | CH3COO-
mesure: 3
pause
formule: CH3-C(=O)-O-CH2-CH3 | éthanoate d'éthyle
groupe: C O | ester
pause
montage: dosage
burette: soude, $c_B = 0{,}10$ mol/L
@fin
```

Un bloc `@chimie` enchaîne des éléments, chacun tracé à son tour (arrêt à chaque `pause`) :

- **Tableau d'avancement** : `avancement: réactifs -> produits` (flèche `->`, `→`, `=` ou `⇌` ; coefficients devant les espèces), puis `initial:` une quantité par espèce, dans l'ordre de l'équation (nombre, `excès` pour le solvant ou un réactif en large excès, ou symbole LaTeX comme `n_1`). Le studio écrit les lignes « initial », « en cours » et « final », calcule x_max et désigne le réactif limitant. `xf: 1.2e-4` ajoute l'état final réel et le taux d'avancement final τ = x_f / x_max ; `unite: mmol` change l'unité.
- **Formules** : écriture « calculatrice » convertie automatiquement : `H2O2`, `Cu2+` (ion monoatomique : le chiffre est la charge), `MnO4-`, `SO4^2-` ou `SO4--`, `Cu(s)`, `(aq)`. Une formule en LaTeX (avec `\`) reste telle quelle.
- **Axe des pH** : `ph: pKa | acide | base`, une ligne par couple (sur le même axe) ; `mesure: 7` marque un pH (étiquette après `|`). Les domaines de prédominance sont colorés de part et d'autre de chaque pKa.
- **Formule semi-développée** : `formule: CH3-CH(OH)-CH3 | nom` ; `-`, `=` et `#` pour les liaisons simple, double et triple ; entre parenthèses après un groupe, une ramification (la première en dessous, la seconde au-dessus ; `(=O)` pour une double liaison). `groupe: C O | ester` entoure les groupes d'atomes nommés et écrit la famille.
- **Montages** : `montage: dosage` (potence, burette graduée, bécher, agitateur magnétique, pH-mètre), `montage: pile` (deux demi-piles, pont salin, résistance, sens des électrons et du courant), `montage: reflux` (chauffe-ballon, ballon, réfrigérant à boules). Les lignes qui suivent changent les légendes : `burette`, `titrant`, `becher`, `agitateur`, `phmetre` ; `anode`, `cathode`, `solution1`, `solution2` (formules) ; `ballon`, `refrigerant`, `chauffe`, `eau`. Les formules d'une légende s'écrivent entre `$…$`.

## Ondes et optique

```
@onde
corde: lambda=0.4 m ; v=2 m/s ; t=0.5 s
point: M 0.6 m
pause
diffraction: lambda=633 nm ; a=0.1 mm ; D=2 m
pause
lentille: f=10 cm ; objet=-30 cm ; h=2 cm
@fin
```

Un bloc `@onde` (ou `@optique`) enchaîne des schémas calculés, chacun suivi de ses résultats et tracé à son tour (arrêt à chaque `pause`). Les paramètres s'écrivent `nom=valeur`, séparés par `;` ; les valeurs acceptent une unité (`nm`, `µm` ou `um`, `mm`, `cm`, `m`, `km`, `s`, `ms`, `m/s`, `Hz`, `kHz`, `°`), convertie dans le Système international.

- **Corde** : `corde: lambda=… ; v=… ; t=…` dessine l'onde progressive à la date t (par défaut deux périodes), sa source S, le front et la célérité, et cote une longueur d'onde. `point: M 0.6 m` place un point à la distance SM de la source ; le studio écrit la période T = λ/v, le retard τ = SM/v et précise si M vibre en phase ou en opposition de phase avec S. `longueur=` fixe la longueur de corde dessinée.
- **Cuve à ondes** : `cuve: lambda=1 cm ; n=5` (rides circulaires vues de dessus, de 1 à 12) ; `f=20 Hz` ajoute la célérité v = λf.
- **Diffraction** : `diffraction: lambda=… ; a=… ; D=…` (ou `fente:`) dessine le laser, la fente, l'écart angulaire θ et la tache centrale ; le studio calcule θ = λ/a et la largeur L = 2λD/a.
- **Prisme** : `prisme: A=60 ; i=50` (angles en degrés) trace la dispersion de la lumière blanche par un verre flint, rayon par rayon, du rouge au violet.
- **Réfraction** : `refraction: n1=1 ; n2=1.5 ; i=30` trace les rayons incident, réfléchi et réfracté avec la normale et les angles ; au-delà de l'angle limite, le studio annonce la réflexion totale. `milieu1=` et `milieu2=` nomment les milieux.
- **Lentille mince** : `lentille: f=10 cm ; objet=-30 cm ; h=2 cm` (distance focale f', positive pour une lentille convergente, négative pour une divergente ; position algébrique de l'objet, négative avant la lentille ; hauteur de l'objet). Le studio trace les trois rayons particuliers et l'image A'B' (prolongements en pointillés pour une image virtuelle), puis écrit la relation de conjugaison, le grandissement γ et la nature de l'image.

## Schéma de SVT

```
@schema
schema: sarcomère | contracté
legende: strie Z
legende: actine
pause
legende: toutes
@fin
```

Un bloc `@schema` (ou `@schéma`) dessine un schéma de la bibliothèque, puis écrit ses légendes en français, chacune avec son trait de rappel, dans l'ordre des lignes `legende:` (arrêt à chaque `pause`). Les légendes se rangent d'elles-mêmes en colonnes à gauche et à droite du dessin, sans se chevaucher.

- `schema: nom | variante` choisit le dessin : `cellule animale`, `cellule végétale`, `mitochondrie`, `sarcomère` (`relâché` ou `contracté`), `chromosome` (`1 chromatide` ou `2 chromatides`), `neurone`, `subduction`, `plante`, `cycle de l'eau`. Les accents, les majuscules et les espaces ne comptent pas.
- `legende: noyau` écrit une légende, désignée par son nom ou par le début de son texte ; `legende: actine | filament d'actine` change le texte écrit ; `legende: toutes` écrit les légendes restantes. Sans aucune ligne `legende:`, toutes les légendes sont écrites.
- `titre:` remplace le titre écrit sous le schéma.
- Le sarcomère est calculé : la bande A garde sa longueur, la bande I raccourcit et la zone H disparaît quand il est contracté.

Légendes disponibles :

| Schéma | Légendes |
| --- | --- |
| cellule animale | membrane plasmique, cytoplasme, noyau, enveloppe nucléaire, nucléole, mitochondrie, réticulum endoplasmique, ribosomes, appareil de Golgi |
| cellule végétale | paroi, membrane plasmique, cytoplasme, vacuole, noyau, chloroplaste, mitochondrie |
| mitochondrie | membrane externe, membrane interne, espace intermembranaire, crête mitochondriale, matrice, ADN mitochondrial, ribosomes |
| sarcomère | sarcomère, strie Z, filament fin d'actine, filament épais de myosine, ligne M, bande A, demi-bande I, zone H (relâché) |
| chromosome | chromatide, centromère, bras court, bras long |
| neurone | corps cellulaire, noyau, dendrite, axone, gaine de myéline, nœud de Ranvier, arborisation terminale |
| subduction | océan, lithosphère océanique, fosse océanique, prisme d'accrétion, lithosphère continentale, volcan, magma, asthénosphère, sens du déplacement |
| plante | fleur, feuille, tige, racines, sol |
| cycle de l'eau | évaporation, condensation, précipitations, ruissellement, infiltration, nappe phréatique, mer |

## Scène 3D

```
@3d
molecule: CH4
pause
cristal: cfc | compact
vue: dessus
pause
adn: ATGCGTACGTTAGC
@fin
```

Un bloc `@3d` (ou `@scene3d`) affiche des scènes en trois dimensions, dessinées par un petit moteur WebGL intégré à l'application (aucune ressource distante), chargé seulement par un cours qui en contient. Rien ne bouge seul : on fait tourner la scène en la glissant à la souris ou au doigt ; au survol, une barre propose les vues préréglées (face, dessus, profil, perspective) et une rotation lente qu'on démarre et arrête à la main. Les résultats calculés sont écrits sous la scène. Sans WebGL, un message remplace la scène et les résultats restent.

- **Molécule** : `molecule: CH4` parmi CH4, NH3, H2O, CO2, HCl, BF3, PCl5, SF6, C2H4, C2H2 et CHFClBr ; géométrie VSEPR exacte, liaisons multiples, couleurs usuelles des éléments, symboles sur les atomes. `molecule: CHFClBr | miroir` montre les deux énantiomères de part et d'autre d'un miroir.
- **Cristal** : `cristal: cs`, `cc`, `cfc` (ou `cubique`, `cubique centré`, `cubique à faces centrées`) ou `nacl` ; `| compact` dessine les atomes tangents. Le studio écrit le nombre d'atomes par maille, la coordinence et la compacité.
- **ADN** : `adn: ATGC…` (de 4 à 40 bases) ou `adn: 20` (nombre de paires) ; double hélice avec ses deux brins, paires A–T et G–C colorées, 10 paires par tour.
- **Particule dans un champ magnétique** : `particule: m=1.67e-27 ; q=1.6e-19 ; v=1e6 ; B=0.1 ; angle=60` (unités SI, angle entre v⃗ et B⃗ en degrés) ; trajectoire circulaire ou en hélice, avec le rayon R, la période T et le pas calculés.
- **Saisons** : `saisons` montre l'orbite de la Terre et son axe incliné de 23,4° aux solstices et aux équinoxes.
- Après une scène : `vue: face`, `dessus`, `profil` ou `perspective` (vue de départ), `etiquettes: non`, `titre:`.

## Génétique

```
@genetique
croisement: AaBb x aabb
pause
croisement: AB/ab x ab/ab
recombinaison: 20
pause
I-1: homme atteint
I-2: femme saine
II-1: femme porteuse | parents: I-1 I-2
II-2: homme sain
III-1: garçon atteint | parents: II-1 II-2
pause
carte: a 0 ; b 12 ; c 20.5
pause
adn: TACCGGAATCCT | transcrit
mutation: 8 A>T
@fin
```

Un bloc `@genetique` (ou `@génétique`) enchaîne des éléments, chacun tracé à son tour (arrêt à chaque `pause`) :

- **Échiquier de croisement** : `croisement: P1 x P2` avec des génotypes écrits deux lettres par gène (`AaBb`, au plus trois gènes) ; `AB/ab` pour des gènes liés (allèles de chaque chromosome de part et d'autre de `/`), suivi de `recombinaison: 20` (pourcentage de gamètes recombinés, de 0 à 50) ; `XAXa` et `XAY` pour un gène porté par le chromosome X. `codominance: oui` donne aux hétérozygotes un phénotype propre. Le studio calcule les gamètes et leurs fréquences, remplit l'échiquier et écrit les proportions phénotypiques (phénotypes entre crochets, dominants en majuscules ; mâles et femelles séparés pour X).
- **Arbre généalogique** : une ligne par individu, `II-3: femme atteinte | parents: I-1 I-2` (génération en chiffres romains, rang dans la génération). Les mots `homme`, `garçon`, `fils`, `père` ou `femme`, `fille`, `mère` donnent le sexe (losange sinon) ; `atteint` remplit le symbole, `porteur` ou `porteuse` y met un point. Les conjoints venus d'ailleurs n'ont pas de parents. Les fratries sont centrées sous leurs parents.
- **Carte factorielle** : `carte: a 0 ; b 12 ; c 20.5`, positions en centimorgans (cM) ; les distances entre gènes voisins sont écrites sous le chromosome.
- **Traduction** : `adn: ATGGCC… | codant` (par défaut) ou `| transcrit` ; le studio écrit l'ARNm, les codons et les acides aminés (code génétique, jusqu'au premier codon stop). `mutation: 8 T>A` (position dans la séquence, base remplacée) ajoute la traduction de l'allèle muté, le codon touché surligné, et nomme la mutation : silencieuse, faux-sens ou non-sens.

## Diagrammes de prépa

```
@diagramme
bode: passe-bas2 | Q=3
pause
phase: pendule
pause
cycle: carnot | Tc=600 ; Tf=300
pause
eph: fer | c=0.01
@fin
```

Un bloc `@diagramme` enchaîne des diagrammes calculés par le studio, chacun tracé à son tour (arrêt à chaque `pause`) : le cadre et les graduations apparaissent d'un coup, puis les courbes se dessinent, avec leurs flèches de sens ; les résultats sont écrits dessous. Une ligne s'écrit `genre: cas | nom=valeur ; nom=valeur` (virgule ou point décimal).

- **Bode** : `bode: passe-bas`, `passe-haut` (premier ordre), `passe-bas2`, `passe-haut2`, `passe-bande` (second ordre, `Q=` facteur de qualité, 0,707 par défaut). Gain en décibels et phase en degrés en fonction de x = ω/ω₀ sur quatre décades, asymptotes en pointillés ; le studio écrit les pentes, la résonance (x_r et G_max) ou la bande passante.
- **Portrait de phase** : `phase: oscillateur | Q=2` (oscillateur amorti, spirales vers l'équilibre, régime nommé) ou `phase: pendule` (orbites fermées, séparatrice en pointillés, révolutions).
- **Cycle dans le diagramme (P, V)** : `cycle: carnot | Tc=600 ; Tf=300`, `cycle: beau-de-rochas | r=8` (ou `otto`), `cycle: diesel | r=16 ; rc=2` ; `gamma=` (1,4 par défaut). Aire du cycle teintée, états A, B, C, D nommés, rendement calculé.
- **Potentiel-pH** : `eph: eau` (domaine de stabilité de l'eau) ou `eph: fer | c=0.01` (concentration de tracé en mol/L ; frontières de Fe, Fe²⁺, Fe³⁺, Fe(OH)₂, Fe(OH)₃).

## Carte de champ

```
@champ
charge: q=1 ; x=-1 ; y=0
charge: q=-1 ; x=1 ; y=0
équipotentielles
pause
@fin
```

Un bloc `@champ` dessine une carte de champ à la même échelle sur les deux axes, sans repère. Les lignes de champ sont intégrées pas à pas par le studio et fléchées.

- **Charges ponctuelles** : `charge: q=… ; x=… ; y=…` (une ligne par charge). Les lignes partent des charges positives (leur nombre est proportionnel à la charge) et aboutissent aux charges négatives ou sortent du cadre. `équipotentielles` ajoute les équipotentielles en pointillés.
- **Aimant droit** : `aimant: L=2 ; x=0 ; y=0 ; angle=0` (angle en degrés) ; pôles nord et sud colorés, lignes du nord vers le sud à l'extérieur.
- **Fils rectilignes perpendiculaires au plan** : `fil: I=1 ; x=… ; y=…` (I > 0 : courant sortant, ⊙ ; I < 0 : entrant, ⊗) ; lignes de champ orientées par la règle de la main droite.
- Un bloc décrit soit des charges, soit des aimants, soit des fils. `lignes: n=12` règle la densité (de 2 à 24 par unité), `fenetre: x=3 ; y=2` les demi-largeurs du cadre, `titre:` la légende. Avec `pause`, la carte s'écrit en trois temps : sources, lignes de champ, équipotentielles.

## Archive `.tableau.zip`

Pour transmettre un cours avec ses annotations (bouton **Partager**), l'application produit une archive zip ordinaire :

| Fichier | Contenu |
|---|---|
| `cours.tableau.md` | le texte du cours, au format décrit ci-dessus |
| `annotations.json` | facultatif : `{ "v": 1, "anchors": { ancre: [tracés] }, "sheets": { étape: brouillon }, "pages": n, "pics": { ancre: [images] } }` |
| `studio-tableau.json` | `{ "app": "studio-tableau", "v": 1, "id": …, "exportedAt": … }` : garde l'identifiant du cours, donc le lien avec ses annotations |

Un tracé est un objet `{ "t", "c", "w", "p" }` : `t` est l'outil (`pen`, `hl`, `arrow`, `ellipse`, `rect`, ou `poly` pour une forme nette reconnue : trait droit, triangle, rectangle ou ellipse tournés, de 2 à 65 points), `c` la couleur (`c1` à `c3`), `w` l'épaisseur et `p` les points aplatis (x, y, pression), en dix-millièmes de largeur d'ancre. `ellipse` et `rect` n'ont que deux points (coins opposés).

Une image posée sur le tableau (`pics`) est un objet `{ "id", "src", "ratio", "x", "y", "w", "rot", "crop" }` : `src` est une data URL PNG, JPEG ou WebP (environ 3 Mo au plus, jamais une adresse distante) ; `ratio` le rapport hauteur / largeur de l'image d'origine ; `x`, `y` le centre de la partie visible et `w` la largeur de l'image entière, en largeurs d'ancre comme les tracés ; `rot` l'angle en degrés ; `crop` la part retirée de chaque côté (gauche, haut, droite, bas, de 0 à 1). 60 images au plus par cours. Une ancre qui commence par `__rappel-` est une image de rappel : un calque de la taille du tableau, affiché à la demande ; ses tracés sont rangés sous la même ancre.

À l'import (**Ouvrir…**), seul le cours est obligatoire : une archive refaite à la main avec un unique `.md`, éventuellement dans un dossier et compressée, est acceptée. Les annotations invalides sont ignorées.
