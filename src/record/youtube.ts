/**
 * Kit de publication YouTube : titre, description (avec les chapitres) et mots-clés, à partir de
 * l'en-tête du cours. TypeScript pur (sans DOM).
 *
 * Limites de YouTube : titre ≤ 100 caractères, description ≤ 5 000, mots-clés ≤ 500 au total ;
 * les chapitres ne sont reconnus que si la liste commence à 00:00 (chaptersText s'en charge).
 */

export interface KitInput {
  /** Titre du cours. */
  title: string;
  chapitre?: string | undefined;
  niveau?: string | undefined;
  /** Chapitres au format YouTube (« 00:00 Introduction », un par ligne), ou chaîne vide. */
  chapters: string;
  /** Nom de la chaîne, signé en fin de description. */
  channel?: string;
}

export interface Kit {
  title: string;
  description: string;
  tags: string[];
}

export const LIMITS = { title: 100, description: 5000, tags: 500 } as const;

const clean = (s: string | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim();

/** Coupe au dernier mot entier qui tient (avec « … »). */
export function clip(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return (space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:—–-]+$/, '') + '…';
}

/** Mot-clé en hashtag : « 2ème Bac » → « #2èmeBac ». */
export const hashtag = (s: string): string =>
  '#' +
  clean(s)
    .split(/[\s'’-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('')
    .replace(/[^\p{L}\p{N}_]/gu, '');

export function youtubeKit(input: KitInput): Kit {
  const title = clean(input.title) || 'Cours de mathématiques';
  const chapitre = clean(input.chapitre);
  const niveau = clean(input.niveau);
  const context = [chapitre, niveau].filter(Boolean).join(' · ');

  const fullTitle = clip(context ? `${title} | ${context}` : title, LIMITS.title);

  const lines = [
    `Correction détaillée, pas à pas : ${title}${context ? ` (${context})` : ''}.`,
    'Chaque étape est expliquée au tableau, avec les formules écrites en direct.'
  ];
  if (input.chapters.trim()) lines.push('', 'Chapitres :', input.chapters.trim());
  const tags = [...new Set(['Maths', 'Mathématiques', niveau, chapitre, 'Bac', 'Correction'].filter(Boolean))];
  lines.push('', tags.slice(0, 5).map(hashtag).join(' '));
  if (input.channel) lines.push('', `— ${input.channel}`);
  const description = clip(lines.join('\n'), LIMITS.description);

  // mots-clés : du plus précis au plus général, sans dépasser 500 caractères (virgules comprises)
  const candidates = [
    ...new Set(
      [
        title,
        chapitre,
        niveau,
        chapitre && niveau ? `${chapitre} ${niveau}` : '',
        'correction',
        'exercice corrigé',
        'maths',
        'bac maths'
      ]
        .map((t) => clean(t).toLowerCase())
        .filter(Boolean)
    )
  ];
  const kept: string[] = [];
  let used = 0;
  for (const t of candidates) {
    const cost = t.length + (kept.length ? 1 : 0);
    if (used + cost > LIMITS.tags) continue;
    kept.push(t);
    used += cost;
  }
  return { title: fullTitle, description, tags: kept };
}
