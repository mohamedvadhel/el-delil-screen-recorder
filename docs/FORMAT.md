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

Une animation montre un phénomène qui évolue dans le temps, avec à côté la courbe de la grandeur suivie (le point courant avance sur la courbe) et la lecture des valeurs. Rien ne démarre seul : le professeur pilote au clavier (`J` lecture ou pause, `.` et `,` pas à pas, `U` ralenti, `0` retour au début), avec les boutons et curseurs qui apparaissent au survol de l'animation, ou depuis la fenêtre présentateur (rien de visible dans la vidéo). Les curseurs changent les paramètres en direct.

| Modèle | Phénomène | Paramètres (défaut) | Courbe |
| --- | --- | --- | --- |
| `ressort` | pendule élastique horizontal, amorti si `h` > 0 | `k` 20 N/m, `m` 0,5 kg, `x0` 5 cm, `h` 0 kg/s | x(t), période propre T₀ |
| `pendule` | pendule simple (grands angles compris) | `L` 1 m, `th0` 30°, `h` 0 s⁻¹ | θ(t), T₀ |
| `chute` | chute verticale avec frottement f = k·v, chronophotographie | `m` 0,1 kg, `k` 0,2 kg/s | v(t), vitesse limite, τ |
| `rc` | charge d'un condensateur (charges sur les armatures, courant) | `E` 6 V, `R` 1 kΩ, `C` 100 µF | u_C(t), E, τ = RC |
| `radioactivite` | décroissance d'un échantillon de 100 noyaux | `t12` 10 s | N(t), t½ |
| `onde` | onde progressive le long d'une corde, source S et point M | `lambda` 0,4 m, `v` 1 m/s, `A` 2 cm, `d` 0,6 m | y_M(t), retard τ = d/v |

- Paramètres : `nom: valeur` ou `nom = valeur`, séparés par `;` ou sur plusieurs lignes, ou sur la ligne du modèle : `modele: rc | R = 2 ; C = 470`. Chaque paramètre a un intervalle permis (l'éditeur le rappelle en cas d'erreur).
- `courbe: non` : la scène seule, sans la courbe.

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
