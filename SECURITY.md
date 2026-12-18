# Sécurité

## Signaler une vulnérabilité

Merci de ne pas ouvrir de ticket public. Utilise l'onglet **Security → Report a vulnerability** du dépôt GitHub (signalement privé). Une réponse est donnée sous 7 jours.

## Principes

**Fonctionnement autonome par défaut.** Le site statique conserve les cours, annotations et vidéos dans le stockage local du navigateur. Aucun service tiers n’est requis.

**Compagnon facultatif.** Le professeur autorise une tablette à recevoir l’image de l’onglet sans audio et l’état du présentateur avec les notes privées. Les commandes autorisées comprennent l’écriture, la navigation, les simulations, la pause et l’arrêt de la vidéo. L’invitation est temporaire, avec contrôle visuel du code avant partage. Le transport direct WebRTC est privilégié. En cas de repli sur WebSocket, le serveur de même origine peut lire et relayer ces données en mémoire. HTTPS est requis entre appareils. Utiliser un serveur privé de confiance et fermer la liaison après usage. Voir [Compagnon](docs/COMPAGNON.md).

**Politique de sécurité du contenu (CSP).** Définie dans `vite.config.ts` (balise meta du build) et `public/_headers` (en-têtes HTTP, à garder identiques) :

- `script-src 'self'` : aucun script en ligne, aucun script distant, aucun `eval` ;
- `style-src 'self'` et `style-src-attr 'unsafe-inline'` : seuls les attributs `style` sont permis (positions calculées et rendu KaTeX), jamais de balise `<style>` injectée ;
- `connect-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`, `frame-ancestors 'none'`.

**En-têtes HTTP** (`public/_headers`) : HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, isolation `Cross-Origin-Opener-Policy` / `Cross-Origin-Resource-Policy`, et `Permissions-Policy` qui n'autorise caméra, micro et capture d'écran qu'à l'application elle-même.

**Contenu des cours.** Un fichier de cours est une donnée non fiable (il peut venir d'une IA ou d'un collègue) :

- l'analyse produit une structure typée (`src/core`), jamais du HTML ;
- le texte est toujours inséré comme texte ; le HTML n'est produit que par des fonctions de rendu dédiées qui échappent les valeurs, et `{@html}` est interdit par ESLint dans les composants ;
- les formules passent par KaTeX avec `trust` limité à la seule commande interne `\htmlClass` ;
- les expressions des courbes sont analysées par un analyseur maison : aucune évaluation de code (`eval` et `new Function` sont interdits par ESLint) ; longueur et imbrication bornées ;
- taille des fichiers limitée (2 Mo) ; clés d'en-tête filtrées contre la pollution de prototype.

**Sauvegardes et stockage.** Les cours et annotations sont rangés dans IndexedDB (Dexie), sur l'appareil. Un fichier de sauvegarde importé est lui aussi non fiable : il est validé champ par champ (`src/storage/backup.ts`), taille bornée à 60 Mo, nombre de tracés, de points et d'ancres limité ; ce qui est invalide est ignoré.

**Archives `.tableau.zip` et correction élève.** Une archive importée est lue par un lecteur maison (`src/storage/zip.ts`) : taille bornée (40 Mo, 40 Mo par fichier, 200 fichiers), taille décompressée vérifiée pendant la décompression (pas de « bombe » zip), CRC contrôlé, archives chiffrées refusées ; le cours et les annotations sont ensuite validés comme une sauvegarde. La correction élève exportée ne contient aucun script ni ressource distante, et jamais les notes du professeur.

**Caméra, micro, capture.** Demandés seulement au clic sur « Enregistrer » ou « Afficher la webcam » (autorisés à l'application seule par `Permissions-Policy`) ; les vidéos restent dans le stockage privé du navigateur (OPFS) jusqu'à leur téléchargement.

**Hors ligne.** Le service worker (`src/pwa/sw.js`, sans dépendance) ne met en cache que les fichiers de l'application, listés au build ; il ignore toute requête vers une autre origine.

**Chaîne d'approvisionnement.** Versions exactes dans `package.json` et `package-lock.json` ; `npm ci --ignore-scripts` en CI ; `npm audit --audit-level=high` bloquant ; Dependabot hebdomadaire ; actions GitHub épinglées par empreinte de commit, permissions minimales (`contents: read`).
