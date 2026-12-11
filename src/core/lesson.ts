import { parseBlocks } from './blocks';
import type { Block, Diagnostic, Group, Lesson, Meta, Step, StepKind } from './types';

/** Mots-clés de blocs reconnus (avec ou sans accents) → type de bloc. */
export const KINDS: Readonly<Record<string, StepKind | 'enonce'>> = {
  enonce: 'enonce',
  énoncé: 'enonce',
  enoncé: 'enonce',
  question: 'question',
  q: 'question',
  exercice: 'question',
  etape: 'etape',
  étape: 'etape',
  step: 'etape',
  demonstration: 'etape',
  démonstration: 'etape',
  preuve: 'etape',
  application: 'etape',
  activite: 'etape',
  activité: 'etape',
  conclusion: 'conclusion',
  bilan: 'conclusion',
  note: 'note',
  remarque: 'note',
  rappel: 'rappel',
  methode: 'rappel',
  méthode: 'rappel',
  astuce: 'rappel',
  definition: 'rappel',
  définition: 'rappel',
  theoreme: 'rappel',
  théorème: 'rappel',
  propriete: 'rappel',
  propriété: 'rappel',
  exemple: 'rappel',
  exemples: 'rappel',
  page: 'page',
  'page-blanche': 'page'
};

const KIND_NAME: Record<StepKind, string> = {
  question: 'Question',
  etape: 'Étape',
  conclusion: 'Conclusion',
  note: 'Note',
  rappel: 'Rappel',
  page: 'Page'
};

const RAPPEL_NAME: Record<string, string> = {
  methode: 'Méthode',
  méthode: 'Méthode',
  astuce: 'Astuce',
  definition: 'Définition',
  définition: 'Définition',
  theoreme: 'Théorème',
  théorème: 'Théorème',
  propriete: 'Propriété',
  propriété: 'Propriété',
  exemple: 'Exemple',
  exemples: 'Exemples'
};

export function slug(s: string): string {
  return (
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'x'
  );
}

/** Limite de taille d'un fichier de cours (protection contre les fichiers aberrants). */
export const MAX_SOURCE_LENGTH = 2_000_000;

interface RawBlock {
  kind: StepKind | 'enonce';
  raw: string;
  head: string;
  lines: string[];
  notes: string[];
  line: number;
  bodyLine: number;
}

export function parseLesson(input: string): Lesson {
  const diagnostics: Diagnostic[] = [];
  let text = String(input ?? '');
  if (text.length > MAX_SOURCE_LENGTH) {
    diagnostics.push({ line: 1, severity: 'error', message: 'Fichier trop volumineux.' });
    text = text.slice(0, MAX_SOURCE_LENGTH);
  }
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  const meta: Meta = {};
  let i = 0;

  // en-tête --- clé: valeur ---
  while (i < lines.length && !(lines[i] ?? '').trim()) i++;
  if ((lines[i] ?? '').trim() === '---') {
    const start = i;
    let end = -1;
    for (let j = i + 1; j < lines.length; j++)
      if ((lines[j] ?? '').trim() === '---') {
        end = j;
        break;
      }
    if (end < 0) diagnostics.push({ line: start + 1, severity: 'error', message: 'En-tête « --- » non fermé.' });
    else {
      for (let j = start + 1; j < end; j++) {
        const m = /^\s*([\wéè-]+)\s*:\s*(.*)$/.exec(lines[j] ?? '');
        if (m) {
          const key = slug(m[1] ?? '').replace(/-/g, '');
          if (key && key !== '__proto__' && key !== 'constructor' && key !== 'prototype')
            meta[key] = (m[2] ?? '').trim();
        } else if ((lines[j] ?? '').trim())
          diagnostics.push({
            line: j + 1,
            severity: 'warning',
            message: 'Ligne d’en-tête ignorée (attendu « clé: valeur »).'
          });
      }
      i = end + 1;
    }
  }

  const raws: RawBlock[] = [];
  let cur: RawBlock | null = null;
  for (; i < lines.length; i++) {
    const line = lines[i] ?? '';
    const ln = i + 1;
    if (!cur) {
      const open = /^:::\s*(\S+)\s*(.*)$/.exec(line);
      if (open) {
        const raw = (open[1] ?? '').toLowerCase();
        const kind = KINDS[raw];
        if (!kind)
          diagnostics.push({
            line: ln,
            severity: 'warning',
            message: `Type de bloc « ${open[1]} » inconnu : traité comme une étape.`
          });
        cur = {
          kind: kind ?? 'etape',
          raw,
          head: (open[2] ?? '').trim(),
          lines: [],
          notes: [],
          line: ln,
          bodyLine: ln + 1
        };
        continue;
      }
      const h = /^#\s+(.+)/.exec(line);
      if (h) {
        if (!meta.titre) meta.titre = (h[1] ?? '').trim();
        continue;
      }
      if (/^:::\s*$/.test(line))
        diagnostics.push({ line: ln, severity: 'warning', message: '« ::: » de fermeture sans bloc ouvert.' });
      else if (line.trim())
        diagnostics.push({ line: ln, severity: 'warning', message: 'Texte hors d’un bloc « ::: » : ignoré.' });
      continue;
    }
    if (/^:::\s*$/.test(line)) {
      raws.push(cur);
      cur = null;
      continue;
    }
    const note = /^\s*>\s?(?:prof\s*:\s*)?(.*)$/i.exec(line);
    if (note) cur.notes.push(note[1] ?? '');
    // la ligne garde sa place (vide) pour que les numéros de ligne restent exacts
    cur.lines.push(note ? '' : line);
  }
  if (cur) {
    raws.push(cur);
    diagnostics.push({ line: cur.line, severity: 'error', message: 'Bloc non fermé : il manque « ::: ».' });
  }

  const used = new Map<string, number>();
  let enonce: Lesson['enonce'] = null;
  const steps: Step[] = [];
  raws.forEach((b, idx) => {
    let label = '';
    let title = b.head;
    const m = /^(\S+)\s*(.*)$/.exec(b.head);
    if (m && /\d/.test(m[1] ?? '') && (m[1] ?? '').length <= 8) {
      label = m[1] ?? '';
      title = m[2] ?? '';
    }
    let blocks: Block[];
    if (b.kind === 'page') {
      let height = 380;
      const src = b.lines.map((l) => {
        const h = /^\s*hauteur\s*:\s*(\d+)/i.exec(l);
        if (h) {
          height = Math.min(2000, Math.max(120, Number(h[1])));
          return '';
        }
        return l;
      });
      blocks = parseBlocks(src, b.bodyLine, diagnostics);
      blocks.push({ t: 'blank', line: b.line, height });
    } else blocks = parseBlocks(b.lines, b.bodyLine, diagnostics);

    if (b.kind === 'enonce') {
      if (enonce)
        diagnostics.push({
          line: b.line,
          severity: 'warning',
          message: 'Plusieurs énoncés : seul le dernier est affiché.'
        });
      enonce = { title: title || 'Énoncé', blocks, line: b.line };
      return;
    }
    const kind = b.kind;
    let id = `${kind}-${slug(label || title || String(idx))}`;
    const n = used.get(id);
    if (n !== undefined) {
      used.set(id, n + 1);
      id = `${id}-${n + 1}`;
    } else used.set(id, 1);
    const kname = kind === 'rappel' ? (RAPPEL_NAME[b.raw] ?? KIND_NAME.rappel) : KIND_NAME[kind];
    let big: string;
    if (kind === 'question') big = `Q${label}`;
    else if (kind === 'note' || kind === 'rappel' || kind === 'page') big = kname;
    else big = label || (kind === 'conclusion' ? 'Bilan' : '•');
    steps.push({
      id,
      kind,
      raw: b.raw,
      label,
      title: title || (kind === 'question' ? 'Question' : kname),
      big,
      notes: b.notes.filter((x) => x.trim()),
      blocks,
      line: b.line
    });
  });

  const groups: Group[] = [];
  let g: Group | null = null;
  steps.forEach((s, k) => {
    if (s.kind === 'question' || !g) {
      g =
        s.kind === 'question'
          ? { title: `Question ${s.label}`.trim(), badge: s.label || '?', steps: [] }
          : { title: 'Introduction', badge: '·', steps: [] };
      groups.push(g);
    }
    g.steps.push(k);
  });

  return { meta, enonce, steps, groups, diagnostics };
}
