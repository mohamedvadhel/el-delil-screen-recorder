/** Modèles de départ de l'éditeur. */
export const TEMPLATES: { id: string; name: string; source: string }[] = [
  {
    id: 'correction',
    name: 'Correction d’exercice',
    source: `---
titre: Exercice 1
chapitre: Chapitre
niveau: 2ème Bac
---

::: enonce Énoncé
Recopie ici l'énoncé complet.
1. Première question.
2. Deuxième question.
:::

::: question 1
Première question.
:::

::: etape 1.1 Méthode
Écris la solution ligne par ligne.
$$
a &= b \\\\
  &= c
$$
:::

::: conclusion 1.2 Conclusion
**Conclusion :** …
:::
`
  },
  {
    id: 'cours',
    name: 'Leçon de cours',
    source: `---
titre: Titre de la leçon
chapitre: Chapitre
niveau: 1ère Bac
---

::: definition Définition
Énoncé de la définition.
:::

::: propriete Propriété
Énoncé de la propriété.
:::

::: exemple Exemple
Un exemple d'application.
@pause
Sa résolution.
:::

::: page Exercice à faire en direct
hauteur: 400
:::
`
  },
  {
    id: 'vide',
    name: 'Fichier vide',
    source: `---
titre: Nouveau cours
---

::: etape 1 Première étape
:::
`
  }
];
