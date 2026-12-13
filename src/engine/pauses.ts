/** Rythme d'écriture et pauses : modèle, préréglages et validation des préférences enregistrées. Sans DOM. */

export type PauseMode = 'aucun' | 'court' | 'long' | 'stop';

export const PAUSE_MODES: readonly { id: PauseMode; label: string }[] = [
  { id: 'aucun', label: 'Aucune' },
  { id: 'court', label: 'Courte' },
  { id: 'long', label: 'Longue' },
  { id: 'stop', label: 'Arrêt' }
];

/** Clés de pause configurables. */
export const PAUSE_KEYS = [
  '.',
  ';',
  ':',
  ',',
  '!?',
  '=',
  '⟺',
  '⟹',
  '≤',
  '<',
  '≠',
  'para',
  'liste',
  'formule',
  'ligne',
  'tableau',
  'figure'
] as const;
export type PauseKey = (typeof PAUSE_KEYS)[number];
export type PauseMap = Record<PauseKey, PauseMode>;

/** Caractère rencontré (ponctuation du texte ou signe d'une formule) → clé de pause. */
export const SIGN_KEY: Readonly<Record<string, PauseKey>> = {
  '.': '.',
  ';': ';',
  ':': ':',
  ',': ',',
  '!': '!?',
  '?': '!?',
  '=': '=',
  '⟺': '⟺',
  '⇔': '⟺',
  '⟹': '⟹',
  '⇒': '⟹',
  '⟸': '⟹',
  '⇐': '⟹',
  '≤': '≤',
  '≥': '≤',
  '⩽': '≤',
  '⩾': '≤',
  '<': '<',
  '>': '<',
  '≠': '≠',
  '≈': '≠',
  '≡': '≠'
};
export const PUNCTUATION = new Set(['.', ';', ':', ',', '!', '?']);

export const PAUSE_GROUPS: readonly {
  title: string;
  rows: readonly { key: PauseKey; label: string; sym: string }[];
}[] = [
  {
    title: 'Ponctuation du texte',
    rows: [
      { key: '.', label: 'Point', sym: '.' },
      { key: ';', label: 'Point-virgule', sym: ';' },
      { key: ':', label: 'Deux-points', sym: ':' },
      { key: ',', label: 'Virgule', sym: ',' },
      { key: '!?', label: 'Points ! et ?', sym: '! ?' }
    ]
  },
  {
    title: 'Signes dans les formules',
    rows: [
      { key: '=', label: 'Égal', sym: '=' },
      { key: '⟺', label: 'Équivalence', sym: '⟺' },
      { key: '⟹', label: 'Implication', sym: '⟹' },
      { key: '≤', label: 'Inégalités larges', sym: '≤ ≥' },
      { key: '<', label: 'Inégalités strictes', sym: '< >' },
      { key: '≠', label: 'Autres signes', sym: '≠ ≈ ≡' }
    ]
  },
  {
    title: 'Structure',
    rows: [
      { key: 'para', label: 'Nouvelle ligne de texte', sym: '↵' },
      { key: 'liste', label: 'Nouvel élément de liste', sym: '•' },
      { key: 'formule', label: 'Avant une formule centrée', sym: '$$' },
      { key: 'ligne', label: 'Nouvelle ligne d’un calcul', sym: '\\\\' },
      { key: 'tableau', label: 'Ligne d’un tableau de variations', sym: '▦' },
      { key: 'figure', label: 'Avant un tableau, une courbe ou une figure', sym: '▤' }
    ]
  }
];

const all = (m: PauseMode): PauseMap => Object.fromEntries(PAUSE_KEYS.map((k) => [k, m])) as PauseMap;

export const PAUSE_PRESETS: Readonly<
  Record<'demo' | 'fluide' | 'pas' | 'continu', { name: string; help: string; map: PauseMap }>
> = {
  demo: {
    name: 'Démonstration',
    help: 'Arrêt aux signes =, ⟺ et ⟹ ; petites respirations ailleurs.',
    map: {
      ...all('aucun'),
      '.': 'court',
      ';': 'court',
      ':': 'court',
      '!?': 'court',
      '=': 'stop',
      '⟺': 'stop',
      '⟹': 'stop',
      para: 'court',
      liste: 'court',
      formule: 'court',
      tableau: 'stop',
      figure: 'court'
    }
  },
  fluide: {
    name: 'Lecture fluide',
    help: 'Jamais d’arrêt : seulement des respirations.',
    map: {
      ...all('aucun'),
      '.': 'long',
      ';': 'court',
      ':': 'court',
      '!?': 'long',
      '=': 'court',
      '⟺': 'court',
      '⟹': 'court',
      para: 'court',
      liste: 'court',
      formule: 'court',
      ligne: 'court',
      tableau: 'long',
      figure: 'long'
    }
  },
  pas: {
    name: 'Pas à pas',
    help: 'Arrêt à chaque phrase, chaque signe et chaque ligne de calcul.',
    map: { ...all('stop'), ',': 'court', '≠': 'court' }
  },
  continu: { name: 'Sans pause', help: 'Écriture continue : seuls les @pause arrêtent.', map: all('aucun') }
};

export const SPEEDS = { lent: 14, normal: 32, rapide: 70, eclair: 140 } as const;
export type SpeedId = keyof typeof SPEEDS;
export const SPEED_NAMES: Readonly<Record<SpeedId, string>> = {
  lent: 'Lent',
  normal: 'Normal',
  rapide: 'Rapide',
  eclair: 'Très rapide'
};

export interface Rhythm {
  /** Caractères de texte par seconde. */
  cps: number;
  /** Multiplicateur de vitesse des formules et des graphiques. */
  mathK: number;
  gfxK: number;
  shortMs: number;
  longMs: number;
  pauses: PauseMap;
  /** Arrêt avant ou après le signe. */
  pos: 'avant' | 'apres';
  /** Appliquer les signes aussi aux formules écrites dans le texte. */
  inline: boolean;
  badge: boolean;
}

export const LIMITS = {
  cps: [5, 160],
  mathK: [0.3, 3],
  gfxK: [0.3, 3],
  shortMs: [100, 2000],
  longMs: [300, 5000]
} as const satisfies Record<string, readonly [number, number]>;

export const DEFAULT_RHYTHM: Rhythm = {
  cps: SPEEDS.normal,
  mathK: 1,
  gfxK: 1,
  shortMs: 450,
  longMs: 1300,
  pauses: { ...PAUSE_PRESETS.demo.map },
  pos: 'avant',
  inline: false,
  badge: true
};

const num = (v: unknown, [lo, hi]: readonly [number, number], d: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const isMode = (v: unknown): v is PauseMode => v === 'aucun' || v === 'court' || v === 'long' || v === 'stop';

/** Valide des préférences lues depuis le stockage (données non fiables) : tout champ invalide reprend sa valeur par défaut. */
export function sanitizeRhythm(raw: unknown): Rhythm {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const p = (r['pauses'] && typeof r['pauses'] === 'object' ? r['pauses'] : {}) as Record<string, unknown>;
  const pauses = { ...DEFAULT_RHYTHM.pauses };
  for (const k of PAUSE_KEYS) {
    const v = Object.hasOwn(p, k) ? p[k] : undefined;
    if (isMode(v)) pauses[k] = v;
  }
  return {
    cps: Math.round(num(r['cps'], LIMITS.cps, DEFAULT_RHYTHM.cps)),
    mathK: num(r['mathK'], LIMITS.mathK, DEFAULT_RHYTHM.mathK),
    gfxK: num(r['gfxK'], LIMITS.gfxK, DEFAULT_RHYTHM.gfxK),
    shortMs: num(r['shortMs'], LIMITS.shortMs, DEFAULT_RHYTHM.shortMs),
    longMs: num(r['longMs'], LIMITS.longMs, DEFAULT_RHYTHM.longMs),
    pauses,
    pos: r['pos'] === 'apres' ? 'apres' : 'avant',
    inline: r['inline'] === true,
    badge: r['badge'] !== false
  };
}

/** Préréglage correspondant exactement à une carte de pauses, s'il existe. */
export function matchPreset(map: PauseMap): keyof typeof PAUSE_PRESETS | null {
  for (const [id, p] of Object.entries(PAUSE_PRESETS) as [keyof typeof PAUSE_PRESETS, (typeof PAUSE_PRESETS)['demo']][])
    if (PAUSE_KEYS.every((k) => p.map[k] === map[k])) return id;
  return null;
}

export function matchSpeed(cps: number): SpeedId | null {
  return (Object.keys(SPEEDS) as SpeedId[]).find((k) => SPEEDS[k] === cps) ?? null;
}
