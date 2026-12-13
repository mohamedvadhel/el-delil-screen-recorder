/**
 * Chimie (bloc @chimie) : tableau d'avancement calculé (réactif limitant, x_max, taux d'avancement final),
 * diagramme de prédominance sur l'axe des pH, formules semi-développées avec groupes caractéristiques,
 * montages (dosage, pile, chauffage à reflux) dessinés en scène.
 * TypeScript pur, sans DOM : src/render/chimie.ts dessine ce qui est calculé ici.
 */
import { add, type Pt, type SceneItem } from './scene';
import type { Diagnostic } from './types';

export interface Species {
  coef: number;
  /** Formule en LaTeX. */
  tex: string;
  side: 'r' | 'p';
  /** Quantité initiale : nombre, « excès » (solvant, réactif en large excès) ou symbole LaTeX (n_1). */
  n0: number | 'exces' | string;
}

export interface Bond {
  a: number;
  b: number;
  order: 1 | 2 | 3;
}
export interface Atom {
  tex: string;
  x: number;
  y: number;
}

export type ChimItem =
  | {
      t: 'avancement';
      species: Species[];
      unit: string;
      /** Avancement maximal (null si des quantités sont symboliques). */
      xmax: number | null;
      /** Indices des réactifs limitants. */
      limit: number[];
      /** Avancement final mesuré (transformation non totale). */
      xf: number | null;
    }
  | { t: 'ph'; couples: { pka: number; acid: string; base: string }[]; mark: { v: number; label: string } | null }
  | { t: 'formule'; atoms: Atom[]; bonds: Bond[]; groups: { atoms: number[]; label: string }[]; name: string }
  | { t: 'montage'; kind: 'dosage' | 'pile' | 'reflux'; items: SceneItem[] }
  | { t: 'pause' };

class ChimError extends Error {}

const num = (s: string): number => {
  const v = Number(s.trim().replace(',', '.'));
  if (!Number.isFinite(v)) throw new ChimError(`Nombre attendu, « ${s.trim()} » reçu.`);
  return v;
};

/**
 * Formule chimique écrite « à la calculatrice » → LaTeX : H2O2 → \mathrm{H_{2}O_{2}}, Cu2+ → \mathrm{Cu^{2+}},
 * MnO4- → \mathrm{MnO_{4}^{-}}, SO4^2- (ou SO4--) → \mathrm{SO_{4}^{2-}}, (aq), (s), (l), (g) en indice d'état. Les formules déjà en LaTeX (\…) restent telles.
 */
export function formula(src: string): string {
  const s = src.trim();
  if (!s || s.includes('\\')) return s;
  const st = /\((aq|s|l|g)\)$/.exec(s);
  let body = st ? s.slice(0, -st[0].length) : s;
  let charge = '';
  const hat = /\^\{?([0-9]*[+-]+)\}?$/.exec(body);
  // ion monoatomique (Cu2+, Fe3+) : le chiffre est la charge ; sinon (MnO4-, NH4+) c'est un indice
  const mono = /^([A-Z][a-z]?)(\d[+-])$/.exec(body);
  const sign = /[+-]+$/.exec(body);
  if (hat) {
    charge = hat[1] ?? '';
    body = body.slice(0, -hat[0].length);
  } else if (mono) {
    charge = mono[2] ?? '';
    body = mono[1] ?? '';
  } else if (sign && body.length > sign[0].length) {
    charge = sign[0].length > 1 ? `${sign[0].length}${sign[0][0]}` : sign[0];
    body = body.slice(0, -sign[0].length);
  }
  const core = body.replace(/([A-Za-z)\]])(\d+)/g, '$1_{$2}');
  return `\\mathrm{${core}${charge ? `^{${charge}}` : ''}}${st ? `_{(\\text{${st[1]}})}` : ''}`;
}

/** « 2 H2O2 + Fe2+ » → espèces avec leur coefficient. */
function species(side: string, which: 'r' | 'p'): Species[] {
  return side.split(/\s\+\s|\s\+(?=\s*\d*\s*[A-Z(\\])/).map((part) => {
    const m = /^\s*(\d+(?:[.,]\d+)?)?\s*(.+?)\s*$/.exec(part);
    const f = m?.[2] ?? '';
    if (!f) throw new ChimError('Espèce manquante dans l’équation.');
    return { coef: m?.[1] ? num(m[1]) : 1, tex: formula(f), side: which, n0: 0 };
  });
}

function avancement(eq: string): Species[] {
  const arrow = /\s*(?:->|→|=|⟶|<=>|⇌)\s*/.exec(eq);
  if (!arrow) throw new ChimError('Équation : réactifs -> produits (par exemple « 2 H2O2 -> 2 H2O + O2 »).');
  const [r, p] = [eq.slice(0, arrow.index), eq.slice(arrow.index + arrow[0].length)];
  if (!r.trim() || !p.trim())
    throw new ChimError('Équation : réactifs et produits attendus de part et d’autre de la flèche.');
  return [...species(r, 'r'), ...species(p, 'p')];
}

/* ---------- formules semi-développées ---------- */

/**
 * Chaîne principale horizontale, groupes séparés par -, = ou # (liaisons simple, double, triple) ;
 * entre parenthèses après un groupe, une ramification dessinée sous lui (la seconde, au-dessus).
 * Exemple : CH3-CH(OH)-CH2-COOH, CH3-C(=O)-O-CH2-CH3.
 */
export function semi(src: string): { atoms: Atom[]; bonds: Bond[] } {
  const atoms: Atom[] = [];
  const bonds: Bond[] = [];
  let i = 0;
  const order = (c: string | undefined): 1 | 2 | 3 | 0 =>
    c === '-' ? 1 : c === '=' ? 2 : c === '#' || c === '≡' ? 3 : 0;
  const group = (): string => {
    const m = /^[A-Za-z0-9]+/.exec(src.slice(i));
    if (!m)
      throw new ChimError(`Formule : groupe d’atomes attendu à la place de « ${src.slice(i, i + 6) || 'la fin'} ».`);
    i += m[0].length;
    return m[0];
  };
  /** Chaîne à partir de (x, y), dans la direction (dx, dy) ; renvoie l'indice du premier groupe. */
  const chain = (x: number, y: number, dx: number, dy: number, from: number, o: 1 | 2 | 3): void => {
    let prev = from;
    let bo = o;
    let k = 0;
    for (;;) {
      const g = group();
      const idx = atoms.push({ tex: formula(g), x: x + dx * k, y: y + dy * k }) - 1;
      if (prev >= 0) bonds.push({ a: prev, b: idx, order: bo });
      let side = 0;
      while (src[i] === '(') {
        i++;
        const bo2 = order(src[i]) || 1;
        if (order(src[i])) i++;
        const s = side++ === 0 ? 1 : -1;
        // ramification perpendiculaire à la chaîne
        const here = atoms[idx] as Atom;
        chain(here.x + dy * s, here.y + dx * s, dy * s, dx * s, idx, bo2);
        if (src[i] !== ')') throw new ChimError('Formule : parenthèse non fermée.');
        i++;
        if (side > 2) throw new ChimError('Formule : au plus deux ramifications par groupe.');
      }
      const ob = order(src[i]);
      if (!ob) return;
      i++;
      prev = idx;
      bo = ob;
      k++;
      if (atoms.length > 40) throw new ChimError('Formule : au plus 40 groupes.');
    }
  };
  chain(0, 0, 1, 0, -1, 1);
  if (i < src.length) throw new ChimError(`Formule : caractère inattendu « ${src.slice(i, i + 6)} ».`);
  return { atoms, bonds };
}

/* ---------- montages ---------- */

const rect = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h]
];
const lbl = (p: Pt, text: string): SceneItem => ({ t: 'label', p, text, color: 1 });
/** Trait de légende : de l'objet vers l'étiquette. */
const leader = (from: Pt, to: Pt, text: string, align: 1 | -1): SceneItem[] => [
  { t: 'path', pts: [from, to], style: 'thin', color: 1 },
  lbl(add(to, [align * 0.25 * Math.max(2, text.length / 3), 0]), text)
];

/** Légende en texte, avec des formules entre $…$ : « soude, $c_B = 0{,}10$ mol/L ». */
export function legendTex(v: string): string {
  return v
    .split('$')
    .map((part, k) => (k % 2 ? part : part ? `\\text{${part.replace(/[{}\\^_#%&~]/g, '')}}` : ''))
    .join('');
}

/** Bécher ouvert en (x, y) : largeur w, hauteur h, rempli jusqu'à `fill`. */
function beaker(x: number, y: number, w: number, h: number, fill: number, color: 1 | 2 | 3 = 2): SceneItem[] {
  return [
    {
      t: 'path',
      pts: [
        [x - 0.15, y + h + 0.1],
        [x, y + h],
        [x, y],
        [x + w, y],
        [x + w, y + h]
      ],
      style: 'line',
      color: 1
    },
    {
      t: 'path',
      pts: [
        [x + 0.05, y + fill],
        [x + w - 0.05, y + fill]
      ],
      style: 'thin',
      color
    }
  ];
}

function montage(kind: 'dosage' | 'pile' | 'reflux', legend: Record<string, string>): SceneItem[] {
  const out: SceneItem[] = [];
  // légendes : texte avec formules entre $…$, formules chimiques pour les électrodes et les solutions
  const CHEM = new Set(['anode', 'cathode', 'solution1', 'solution2']);
  const L = (k: string, d: string): string => {
    const v = legend[k];
    if (v === undefined) return d;
    return CHEM.has(k)
      ? v
          .split(/\s\+\s/)
          .map(formula)
          .join(' + ')
      : legendTex(v);
  };
  if (kind === 'dosage') {
    // potence, burette graduée avec robinet, bécher sur agitateur magnétique, sonde du pH-mètre
    out.push({
      t: 'path',
      pts: [
        [-1.6, 0],
        [-1.6, 9.5]
      ],
      style: 'line',
      color: 1
    });
    out.push({
      t: 'path',
      pts: [
        [-2.4, 0],
        [3.4, 0]
      ],
      style: 'line',
      color: 1
    });
    out.push({
      t: 'path',
      pts: [
        [-1.6, 8.6],
        [-0.2, 8.6]
      ],
      style: 'line',
      color: 1
    });
    out.push({ t: 'path', pts: rect(-0.2, 4.6, 0.4, 4.6), closed: true, style: 'line', color: 1 });
    const ticks: Pt[] = [];
    for (let k = 0; k <= 10; k++) ticks.push([0.2, 5 + k * 0.4], [k % 5 ? 0.08 : -0.05, 5 + k * 0.4]);
    out.push({ t: 'path', pts: ticks, style: 'hatch', color: 1 });
    out.push({
      t: 'path',
      pts: [
        [-0.12, 8.3],
        [0.12, 8.3]
      ],
      style: 'thin',
      color: 2
    });
    out.push({
      t: 'path',
      pts: [
        [0, 4.6],
        [0, 4.1]
      ],
      style: 'line',
      color: 1
    });
    out.push({
      t: 'path',
      pts: [
        [-0.3, 4.35],
        [0.3, 4.35]
      ],
      style: 'line',
      color: 1
    });
    out.push(...beaker(-1, 1, 2, 2.4, 1.3));
    out.push({ t: 'path', pts: rect(-1.4, 0, 2.8, 1), closed: true, style: 'line', color: 1 });
    out.push({
      t: 'path',
      pts: [
        [-0.3, 1.15],
        [0.3, 1.15]
      ],
      style: 'line',
      color: 3
    });
    out.push({
      t: 'path',
      pts: [
        [0.6, 1.3],
        [0.6, 3.9],
        [2.6, 3.9],
        [2.6, 3.2]
      ],
      style: 'line',
      color: 1
    });
    out.push({ t: 'path', pts: rect(2, 2, 1.2, 1.2), closed: true, style: 'line', color: 1 });
    out.push(lbl([2.6, 2.6], '\\text{pH}'));
    out.push(...leader([0.2, 7], [1.2, 7], L('burette', '\\text{burette graduée}'), 1));
    out.push(lbl([-3.9, 2.2], L('becher', '\\text{solution titrée}')));
    out.push({
      t: 'path',
      pts: [
        [-1, 2.2],
        [-2.0, 2.2]
      ],
      style: 'thin',
      color: 1
    });
    out.push(lbl([0, -0.45], L('agitateur', '\\text{agitateur magnétique}')));
    out.push(lbl([2.6, 1.55], L('phmetre', '\\text{pH-mètre}')));
    out.push(lbl([2.4, 9.0], L('titrant', '\\text{solution titrante}')));
    return out;
  }
  if (kind === 'pile') {
    // deux béchers, électrodes, pont salin, circuit extérieur avec résistance, sens des électrons
    const [a, b] = [L('anode', '\\mathrm{Zn}'), L('cathode', '\\mathrm{Cu}')];
    out.push(...beaker(-3.5, 0, 2.6, 2.6, 1.9), ...beaker(0.9, 0, 2.6, 2.6, 1.9));
    out.push({ t: 'path', pts: rect(-2.45, 0.6, 0.4, 3.4), closed: true, style: 'line', color: 1 });
    out.push({ t: 'path', pts: rect(2.05, 0.6, 0.4, 3.4), closed: true, style: 'line', color: 3 });
    out.push({
      t: 'path',
      pts: [
        [-1.3, 1.1],
        [-1.3, 3.1],
        [1.3, 3.1],
        [1.3, 1.1]
      ],
      style: 'line',
      color: 2
    });
    out.push({
      t: 'path',
      pts: [
        [-1.0, 1.1],
        [-1.0, 2.8],
        [1.0, 2.8],
        [1.0, 1.1]
      ],
      style: 'line',
      color: 2
    });
    out.push({
      t: 'path',
      pts: [
        [-2.25, 4],
        [-2.25, 5.2],
        [-0.6, 5.2]
      ],
      style: 'line',
      color: 1
    });
    out.push({
      t: 'path',
      pts: [
        [0.6, 5.2],
        [2.25, 5.2],
        [2.25, 4]
      ],
      style: 'line',
      color: 1
    });
    out.push({ t: 'path', pts: rect(-0.6, 4.95, 1.2, 0.5), closed: true, style: 'line', color: 1 });
    out.push({ t: 'vec', a: [-2.1, 5.7], b: [-1.3, 5.7], label: 'e^-', color: 3 });
    out.push({ t: 'vec', a: [2.1, 4.7], b: [1.3, 4.7], label: 'I', color: 2 });
    out.push(lbl([0, 5.9], '\\text{R}'));
    out.push(lbl([-2.25, 4.4 - 4.8], a), lbl([2.25, 4.4 - 4.8], b));
    out.push(lbl([-2.2, -1.0], L('solution1', '\\mathrm{Zn^{2+}} + \\mathrm{SO_4^{2-}}')));
    out.push(lbl([2.2, -1.0], L('solution2', '\\mathrm{Cu^{2+}} + \\mathrm{SO_4^{2-}}')));
    out.push(lbl([0, 3.5], '\\text{pont salin}'));
    out.push(lbl([-2.85, 3.7], '\\ominus'), lbl([2.85, 3.7], '\\oplus'));
    return out;
  }
  // chauffage à reflux : chauffe-ballon, ballon, réfrigérant à boules avec arrivée et sortie d'eau
  out.push({
    t: 'path',
    pts: [
      [-2, 0],
      [-2, 9],
      [-1.4, 9]
    ],
    style: 'line',
    color: 1
  });
  out.push({
    t: 'path',
    pts: [
      [-1.6, 0.2],
      [1.6, 0.2],
      [1.6, 1.4],
      [-1.6, 1.4]
    ],
    closed: true,
    style: 'line',
    color: 1
  });
  out.push({ t: 'circle', c: [0, 2.2], r: 1.05, style: 'line', color: 1 });
  out.push({
    t: 'path',
    pts: [
      [-0.75, 1.75],
      [0.75, 1.75]
    ],
    style: 'thin',
    color: 2
  });
  out.push({
    t: 'path',
    pts: [
      [-0.25, 3.2],
      [-0.25, 3.8]
    ],
    style: 'line',
    color: 1
  });
  out.push({
    t: 'path',
    pts: [
      [0.25, 3.2],
      [0.25, 3.8]
    ],
    style: 'line',
    color: 1
  });
  out.push({ t: 'path', pts: rect(-0.45, 3.8, 0.9, 4.8), closed: true, style: 'line', color: 1 });
  for (let k = 0; k < 4; k++) out.push({ t: 'circle', c: [0, 4.4 + k * 1.15], r: 0.32, style: 'thin', color: 2 });
  out.push({ t: 'vec', a: [1.6, 4.2], b: [0.45, 4.2], label: '', color: 2 });
  out.push({ t: 'vec', a: [0.45, 8.1], b: [1.6, 8.1], label: '', color: 2 });
  out.push(lbl([3.1, 4.2], L('eau', '\\text{arrivée d’eau}')), lbl([3.1, 8.1], '\\text{sortie d’eau}'));
  out.push(lbl([0, -0.35], L('chauffe', '\\text{chauffe-ballon}')));
  out.push(...leader([1.0, 2.6], [2.2, 2.6], L('ballon', '\\text{mélange réactionnel}'), 1));
  out.push(...leader([-0.45, 6.2], [-1.2, 6.2], L('refrigerant', '\\text{réfrigérant}'), -1));
  return out;
}

/* ---------- analyse du bloc ---------- */

export function parseChimie(
  body: readonly { text: string; line: number }[],
  line: number,
  diag: Diagnostic[]
): ChimItem[] | null {
  const before = diag.length;
  const items: ChimItem[] = [];
  let cur: ChimItem | null = null;
  let mont: { kind: 'dosage' | 'pile' | 'reflux'; legend: Record<string, string> } | null = null;
  const flushMontage = (): void => {
    if (mont) items.push({ t: 'montage', kind: mont.kind, items: montage(mont.kind, mont.legend) });
    mont = null;
  };
  for (const { text, line: ln } of body) {
    const t = text.trim();
    if (!t || t.startsWith('%')) continue;
    try {
      if (/^pause$/i.test(t)) {
        flushMontage();
        items.push({ t: 'pause' });
        cur = null;
        continue;
      }
      const m = /^([\wÀ-ÿ-]+)\s*:\s*(.*)$/.exec(t);
      if (!m) throw new ChimError(`Ligne de chimie inconnue : « ${t} ».`);
      const key = (m[1] ?? '').toLowerCase();
      const val = (m[2] ?? '').trim();
      if (mont && !['montage', 'avancement', 'ph', 'formule'].includes(key)) {
        mont.legend[key] = val;
        continue;
      }
      switch (key) {
        case 'avancement': {
          flushMontage();
          const sp = avancement(val);
          cur = { t: 'avancement', species: sp, unit: 'mol', xmax: null, limit: [], xf: null };
          items.push(cur);
          break;
        }
        case 'initial':
        case 'unite':
        case 'unité':
        case 'xf': {
          if (!cur || cur.t !== 'avancement') throw new ChimError(`« ${key}: » suit une ligne « avancement: ».`);
          if (key === 'xf') cur.xf = num(val);
          else if (key !== 'initial') cur.unit = val;
          else {
            const vals = val.split(';').map((v) => v.trim());
            if (vals.length !== cur.species.length)
              throw new ChimError(
                `Quantités initiales : ${cur.species.length} valeurs attendues (une par espèce), ${vals.length} reçues.`
              );
            cur.species.forEach((s, k) => {
              const v = vals[k] ?? '0';
              s.n0 = /^exc[eè]s$/i.test(v) ? 'exces' : /^-?\d+([.,]\d+)?(e-?\d+)?$/i.test(v) ? num(v) : v;
              if (typeof s.n0 === 'number' && s.n0 < 0) throw new ChimError('Quantités initiales positives.');
            });
          }
          break;
        }
        case 'ph': {
          flushMontage();
          const [pka = '', acid = '', base = ''] = val.split('|').map((x) => x.trim());
          const couple = { pka: num(pka.replace(/^pka\s*=\s*/i, '')), acid: formula(acid), base: formula(base) };
          if (!acid || !base) throw new ChimError('Couple : « ph: 4,8 | CH3COOH | CH3COO- ».');
          if (couple.pka < 0 || couple.pka > 14) throw new ChimError('pKa entre 0 et 14.');
          if (cur?.t === 'ph') cur.couples.push(couple);
          else {
            cur = { t: 'ph', couples: [couple], mark: null };
            items.push(cur);
          }
          break;
        }
        case 'mesure': {
          if (!cur || cur.t !== 'ph') throw new ChimError('« mesure: » suit une ligne « ph: ».');
          const [v = '', l = ''] = val.split('|').map((x) => x.trim());
          cur.mark = { v: num(v), label: l || `\\text{pH} = ${v}` };
          break;
        }
        case 'formule': {
          flushMontage();
          const [f = '', name = ''] = val.split('|').map((x) => x.trim());
          const s = semi(f.replace(/\s+/g, ''));
          cur = { t: 'formule', ...s, groups: [], name };
          items.push(cur);
          break;
        }
        case 'groupe': {
          if (!cur || cur.t !== 'formule') throw new ChimError('« groupe: » suit une ligne « formule: ».');
          const [g = '', label = ''] = val.split('|').map((x) => x.trim());
          const want = g
            .split(/[\s-]+/)
            .filter(Boolean)
            .map(formula);
          const f = cur;
          const hit = f.atoms.map((a, k) => (want.includes(a.tex) ? k : -1)).filter((k) => k >= 0);
          if (!hit.length) throw new ChimError(`Groupe « ${g} » absent de la formule.`);
          f.groups.push({ atoms: hit, label });
          break;
        }
        case 'montage': {
          flushMontage();
          const k = val.toLowerCase().split(/\s/)[0] ?? '';
          if (k !== 'dosage' && k !== 'pile' && k !== 'reflux')
            throw new ChimError(`Montage inconnu « ${val} » : dosage, pile ou reflux.`);
          mont = { kind: k, legend: {} };
          cur = null;
          break;
        }
        default:
          throw new ChimError(
            `Ligne de chimie inconnue : « ${t} » (avancement, initial, xf, unite, ph, mesure, formule, groupe, montage, pause).`
          );
      }
    } catch (e) {
      if (!(e instanceof ChimError)) throw e;
      diag.push({ line: ln, severity: 'error', message: e.message });
    }
  }
  flushMontage();
  for (const it of items) if (it.t === 'avancement') solve(it, line, diag);
  if (diag.length > before) return null;
  if (!items.length) {
    diag.push({ line, severity: 'error', message: 'Bloc de chimie vide : avancement, ph, formule ou montage.' });
    return null;
  }
  return items;
}

/** Avancement maximal et réactif(s) limitant(s). */
function solve(it: Extract<ChimItem, { t: 'avancement' }>, line: number, diag: Diagnostic[]): void {
  const reac = it.species.map((s, k) => ({ s, k })).filter(({ s }) => s.side === 'r' && s.n0 !== 'exces');
  if (reac.some(({ s }) => typeof s.n0 !== 'number')) return;
  if (!reac.length) {
    diag.push({ line, severity: 'error', message: 'Avancement : au moins un réactif qui n’est pas en excès.' });
    return;
  }
  const xs = reac.map(({ s }) => (s.n0 as number) / s.coef);
  const xmax = Math.min(...xs);
  it.xmax = xmax;
  it.limit = reac.filter((_, j) => Math.abs((xs[j] ?? 0) - xmax) <= 1e-12 * Math.max(1, xmax)).map(({ k }) => k);
  if (it.xf !== null && (it.xf < 0 || it.xf > xmax * (1 + 1e-9)))
    diag.push({ line, severity: 'error', message: 'Avancement final : entre 0 et x_max.' });
}
