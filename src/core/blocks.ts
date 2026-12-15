import { parseInline } from './inline';
import { compile, evalConst, ExprError } from './expr';

/** Mot du bloc → type de bloc de sciences (analyse et rendu chargés à la demande). */
const SCI: Readonly<Record<string, SciKind>> = {
  figure: 'figure',
  circuit: 'circuit',
  mecanique: 'mecanique',
  mécanique: 'mecanique',
  animation: 'animation',
  chimie: 'chimie',
  genetique: 'genetique',
  génétique: 'genetique',
  onde: 'onde',
  optique: 'onde',
  schema: 'schema',
  schéma: 'schema',
  '3d': 'scene3d',
  scene3d: 'scene3d',
  diagramme: 'diagramme',
  champ: 'champ'
};
import type { Block, CurveItem, Diagnostic, MathRow, SciKind, SignSlot, TableRow, VarPoint, VarValue } from './types';

/** Découpe une chaîne LaTeX au séparateur donné, hors accolades et hors environnements \begin…\end. */
export function splitTop(s: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let env = 0;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === '\\' && s.startsWith('\\begin', i)) env++;
    if (c === '\\' && s.startsWith('\\end', i)) env = Math.max(0, env - 1);
    if (c === '{') depth++;
    if (c === '}') depth = Math.max(0, depth - 1);
    if (depth === 0 && env === 0 && s.startsWith(sep, i) && !(sep === '&' && s.charAt(i - 1) === '\\')) {
      out.push(cur);
      cur = '';
      i += sep.length - 1;
      continue;
    }
    if (sep === '\\\\' && c === '\\' && s.charAt(i + 1) === '\\') {
      cur += '\\\\';
      i++;
      continue;
    }
    cur += c;
  }
  out.push(cur);
  return out;
}

export function parseDisplay(src: string): { aligned: boolean; rows: MathRow[] } {
  const rows = splitTop(src, '\\\\')
    .map((r) => r.trim())
    .filter(Boolean);
  const aligned = rows.some((r) => splitTop(r, '&').length > 1);
  return {
    aligned,
    rows: rows.map((r) => {
      const c = splitTop(r, '&');
      if (!aligned || c.length < 2) return { right: r };
      return { left: (c[0] ?? '').trim(), right: c.slice(1).join(' ').trim() };
    })
  };
}

const items = (s: string): string[] => s.split(';').map((x) => x.trim());

/* ---------- @tableau ---------- */

function varValue(s: string): VarValue {
  const m = /^([hmb])\s*:\s*(.*)$/i.exec(s);
  return m ? { pos: (m[1] ?? 'm').toLowerCase() as VarValue['pos'], tex: (m[2] ?? '').trim() } : { pos: 'm', tex: s };
}

export function parseTableau(lines: { text: string; line: number }[], start: number, diag: Diagnostic[]): Block {
  let xs: string[] | null = null;
  let xLabel = 'x';
  const rows: TableRow[] = [];
  const pending: { k: 's' | 'v'; label: string; it: string[]; line: number }[] = [];
  for (const { text, line } of lines) {
    const l = text.trim();
    if (!l) continue;
    if (/^pause$/i.test(l)) {
      pending.push({ k: 's', label: '\u0000pause', it: [], line });
      continue;
    }
    const m = /^([^\s:]+)\s*([^:]*?)\s*:\s*(.*)$/.exec(l);
    if (!m) {
      diag.push({
        line,
        severity: 'error',
        message: `Tableau : ligne « ${l} » non comprise (attendu « x: … », « signe … : … » ou « variation … : … »).`
      });
      continue;
    }
    const key = (m[1] ?? '').toLowerCase();
    const label = (m[2] ?? '').trim();
    const rest = m[3] ?? '';
    if (key === 'x' || key === 't') {
      xs = items(rest);
      xLabel = label || key;
    } else if (key.startsWith('signe')) pending.push({ k: 's', label, it: items(rest), line });
    else if (key.startsWith('var')) pending.push({ k: 'v', label, it: items(rest), line });
    else
      diag.push({
        line,
        severity: 'error',
        message: `Tableau : type de ligne « ${m[1]} » inconnu (x, signe, variation).`
      });
  }
  if (!xs || xs.length < 2) {
    diag.push({
      line: start,
      severity: 'error',
      message: 'Tableau : il faut une ligne « x: a ; b ; … » avec au moins deux valeurs.'
    });
    return { t: 'error', line: start, message: 'Tableau incomplet : ligne « x: … » manquante.' };
  }
  const n = xs.length;
  const C = 2 * n - 1;
  for (const r of pending) {
    if (r.label === '\u0000pause') {
      rows.push({ t: 'pause' });
      continue;
    }
    if (r.k === 's') {
      let slots: SignSlot[] = r.it;
      if (slots.length === n - 1) slots = slots.flatMap((s) => ['', s]).concat(['']);
      else if (slots.length === 2 * n - 3) slots = ['', ...slots, ''];
      if (slots.length !== C) {
        diag.push({
          line: r.line,
          severity: 'error',
          message: `Ligne de signe : ${n - 1}, ${2 * n - 3} ou ${C} éléments attendus, ${r.it.length} trouvés.`
        });
        continue;
      }
      rows.push({ t: 'signe', label: r.label, slots: slots.map((s) => (s === 'd' ? '||' : s)) });
    } else {
      if (r.it.length !== n) {
        diag.push({
          line: r.line,
          severity: 'error',
          message: `Ligne de variation : ${n} éléments attendus (un par valeur de x), ${r.it.length} trouvés.`
        });
        continue;
      }
      const points: VarPoint[] = r.it.map((s) => {
        if (s.includes('||')) {
          const [a = '', b = ''] = s.split('||');
          return { left: varValue(a.trim()), right: varValue(b.trim()) };
        }
        return { left: varValue(s) };
      });
      rows.push({ t: 'variation', label: r.label, points });
    }
  }
  return { t: 'tableau', line: start, xLabel, xs, rows };
}

/* ---------- @courbe ---------- */

export function parseCourbe(lines: { text: string; line: number }[], start: number, diag: Diagnostic[]): Block {
  let x: [number, number] = [-1, 5];
  let y: [number, number] = [-1, 5];
  let grid = true;
  let ortho = false;
  let logx = false;
  let names: [string, string] | null = null;
  const its: CurveItem[] = [];
  let nf = 0;
  /** Fonction n° k (à partir de 1, hors « droite: ») : indice dans its. */
  const fn = (k: string | undefined): number => {
    const want = Math.max(1, Number.parseInt(k ?? '1', 10) || 1);
    let seen = 0;
    const at = its.findIndex((it) => it.t === 'fonction' && !it.dashed && ++seen === want);
    if (at < 0)
      throw new ExprError(
        want > 1 ? `il n'y a pas de fonction n° ${want}` : 'ajoute d’abord une ligne « fonction: … »'
      );
    return at;
  };
  const colorOf = (opts: string[], d: 1 | 2 | 3): 1 | 2 | 3 =>
    Number(opts.find((o) => /^[123]$/.test(o)) ?? d) as 1 | 2 | 3;
  const labelOf = (opts: string[]): string | undefined => opts.find((o) => o && !/^[123]$/.test(o));
  for (const { text, line } of lines) {
    const l = text.trim();
    if (!l) continue;
    if (/^pause$/i.test(l)) {
      its.push({ t: 'pause' });
      continue;
    }
    const m = /^([\wéèà]+)\s*:\s*(.*)$/.exec(l);
    if (!m) {
      diag.push({ line, severity: 'error', message: `Courbe : ligne « ${l} » non comprise.` });
      continue;
    }
    const k = (m[1] ?? '').toLowerCase();
    const v = m[2] ?? '';
    const parts = v.split('|').map((s) => s.trim());
    const p0 = parts[0] ?? '';
    try {
      if (k === 'x' || k === 'y') {
        const a = items(p0).map(evalConst);
        const [lo, hi] = a;
        if (a.length !== 2 || lo === undefined || hi === undefined || !(hi > lo))
          throw new ExprError(`intervalle ${k} invalide (écris « ${k}: min ; max »)`);
        const log = k === 'x' && parts.slice(1).some((o) => /^log/i.test(o));
        if (log && !(lo > 0)) throw new ExprError('échelle logarithmique : les abscisses doivent être positives');
        if (k === 'x') {
          x = [lo, hi];
          logx = log;
        } else y = [lo, hi];
      } else if (k === 'axes') {
        const [nx, ny] = splitTop(p0, ';').map((s) => s.trim());
        if (!nx || !ny) throw new ExprError('axes : écris « axes: t\\,(\\text{s}) ; u\\,(\\text{V}) »');
        names = [nx, ny];
      } else if (k === 'tangente') {
        const [a, n] = items(p0);
        const f = fn(n);
        const opts = parts.slice(1);
        const label = labelOf(opts);
        its.push({ t: 'tangente', f, a: evalConst(a ?? ''), color: colorOf(opts, 1), ...(label ? { label } : {}) });
      } else if (k === 'verticale' || k === 'asymptote') {
        const c = evalConst(p0.replace(/^x\s*=\s*/i, ''));
        const opts = parts.slice(1);
        const label = labelOf(opts) ?? (k === 'asymptote' ? `x=${p0.replace(/^x\s*=\s*/i, '')}` : undefined);
        its.push({ t: 'verticale', x: c, color: colorOf(opts, 1), ...(label ? { label } : {}) });
      } else if (k === 'lecture') {
        // lecture: 2 — lecture: y = 0.5 (abscisse où la courbe vaut 0.5) — « ; 2 » : deuxième fonction
        const [a, n] = items(p0);
        const f = fn(n);
        const fi = its[f];
        const yv = /^y\s*=\s*(.+)$/i.exec(a ?? '');
        let at: number;
        if (yv && fi?.t === 'fonction') {
          const target = evalConst(yv[1] ?? '');
          const g = compile(fi.expr);
          const found = solve((t) => g(t) - target, x[0], x[1], logx);
          if (found === null) throw new ExprError(`la courbe n'atteint pas y = ${yv[1]} dans la fenêtre`);
          at = found;
        } else at = evalConst(a ?? '');
        const [lx, ly] = parts.slice(1);
        its.push({ t: 'lecture', f, x: at, ...(lx ? { lx } : {}), ...(ly ? { ly } : {}) });
      } else if (k === 'mesures' || k === 'mesure') {
        const pts = items(p0).map((pq): [number, number] => {
          const xy = pq.split(/\s+/).filter(Boolean).map(evalConst);
          if (xy.length !== 2) throw new ExprError('mesures : écris « mesures: 0 0 ; 1 2.1 ; 2 3.9 »');
          return [xy[0] ?? 0, xy[1] ?? 0];
        });
        const opts = parts.slice(1);
        const label = labelOf(opts);
        its.push({ t: 'mesures', pts, color: colorOf(opts, 3), ...(label ? { label } : {}) });
      } else if (k === 'grille') grid = !/^(non|no|0|false)$/i.test(v.trim());
      else if (k === 'repere' || k === 'repère') ortho = /ortho/i.test(v);
      else if (k === 'fonction' || k === 'droite' || k === 'courbe') {
        const expr = p0.replace(/^[a-z]\s*\(x\)\s*=\s*/i, '').replace(/^y\s*=\s*/i, '');
        compile(expr);
        const opts = parts.slice(1);
        const dashed = k === 'droite' || opts.some((o) => /pointill/i.test(o));
        const colorOpt = opts.find((o) => /^[123]$/.test(o));
        const color = Number(colorOpt ?? (k === 'droite' ? 1 : Math.min(3, nf + 2))) as 1 | 2 | 3;
        const labelOpt = opts.find((o) => !/^[123]$/.test(o) && !/pointill/i.test(o));
        const label = labelOpt ?? (k === 'droite' ? `y=${expr}` : undefined);
        its.push(
          label === undefined ? { t: 'fonction', expr, color, dashed } : { t: 'fonction', expr, color, dashed, label }
        );
        if (k !== 'droite') nf++;
      } else if (k === 'point') {
        const xy = items(p0).map(evalConst);
        const [px, py] = xy;
        if (xy.length !== 2 || px === undefined || py === undefined)
          throw new ExprError('point : écris « point: x ; y | nom »');
        its.push(parts[1] ? { t: 'point', x: px, y: py, label: parts[1] } : { t: 'point', x: px, y: py });
      } else if (k === 'escalier' || k === 'suite') {
        const a = items(p0);
        const u0 = evalConst((a[0] ?? '').replace(/^u_?0\s*=\s*/i, ''));
        const n = Math.min(12, Math.max(1, Number.parseInt(a[1] ?? '4', 10) || 4));
        its.push({ t: 'escalier', u0, n, name: parts[1] || 'u', f: fn('1') });
      } else
        throw new ExprError(
          `type de ligne « ${m[1]} » inconnu (x, y, axes, fonction, droite, point, tangente, asymptote, verticale, lecture, mesures, escalier, grille, repere, pause)`
        );
    } catch (e) {
      diag.push({ line, severity: 'error', message: `Courbe : ${e instanceof Error ? e.message : String(e)}.` });
    }
  }
  return { t: 'courbe', line: start, x, y, grid, ortho, logx, names, items: its };
}

/** Abscisse où g s'annule dans [a, b] (premier changement de signe, puis dichotomie) ; null s'il n'y en a pas. */
export function solve(g: (x: number) => number, a: number, b: number, log = false): number | null {
  const at = (u: number): number => (log ? 10 ** u : u);
  const [u0, u1] = log ? [Math.log10(a), Math.log10(b)] : [a, b];
  const val = (u: number): number => {
    try {
      return g(at(u));
    } catch {
      return NaN;
    }
  };
  const N = 600;
  let pu = u0;
  let pv = val(u0);
  if (pv === 0) return at(u0);
  for (let i = 1; i <= N; i++) {
    const u = u0 + ((u1 - u0) * i) / N;
    const v = val(u);
    if (v === 0) return at(u);
    if (Number.isFinite(v) && Number.isFinite(pv) && Math.sign(v) !== Math.sign(pv)) {
      let lo = pu;
      let hi = u;
      for (let k = 0; k < 60; k++) {
        const mid = (lo + hi) / 2;
        const mv = val(mid);
        if (Math.sign(mv) === Math.sign(val(lo))) lo = mid;
        else hi = mid;
      }
      return at((lo + hi) / 2);
    }
    pu = u;
    pv = v;
  }
  return null;
}

/* ---------- contenu d'un bloc ---------- */

/** Analyse le contenu d'un bloc. `first` = numéro de la première ligne dans le fichier. */
export function parseBlocks(src: string[], first: number, diag: Diagnostic[]): Block[] {
  const out: Block[] = [];
  let para: { line: number; lines: string[] } | null = null;
  let list: { line: number; ordered: boolean; items: string[] } | null = null;
  const flushP = (): void => {
    if (para) out.push({ t: 'p', line: para.line, lines: para.lines.map(parseInline) });
    para = null;
  };
  const flushL = (): void => {
    if (list) out.push({ t: 'list', line: list.line, ordered: list.ordered, items: list.items.map(parseInline) });
    list = null;
  };
  for (let i = 0; i < src.length; i++) {
    const ln = first + i;
    const t = (src[i] ?? '').trim();
    if (t.startsWith('$$')) {
      flushP();
      flushL();
      let buf = t.slice(2);
      const b = buf.trim();
      if (b.length >= 2 && b.endsWith('$$')) buf = b.slice(0, -2);
      else {
        let closed = false;
        while (++i < src.length) {
          const x = (src[i] ?? '').trim();
          if (x.endsWith('$$')) {
            buf += '\n' + x.slice(0, -2);
            closed = true;
            break;
          }
          buf += '\n' + x;
        }
        if (!closed)
          diag.push({ line: ln, severity: 'error', message: 'Formule centrée non fermée : il manque « $$ ».' });
      }
      const d = parseDisplay(buf);
      if (d.rows.length) out.push({ t: 'math', line: ln, ...d });
      continue;
    }
    const g =
      /^@(tableau|courbe|graphe|figure|circuit|mecanique|mécanique|animation|chimie|genetique|génétique|onde|optique|schema|schéma|3d|scene3d|diagramme|champ)\b/i.exec(
        t
      );
    if (g) {
      flushP();
      flushL();
      const body: { text: string; line: number }[] = [];
      let closed = false;
      while (++i < src.length) {
        const x = src[i] ?? '';
        if (/^@fin\b/i.test(x.trim())) {
          closed = true;
          break;
        }
        body.push({ text: x, line: first + i });
      }
      if (!closed) diag.push({ line: ln, severity: 'error', message: `« @${g[1]} » sans « @fin ».` });
      const kind = (g[1] ?? '').toLowerCase();
      const sci = SCI[kind];
      if (sci) {
        out.push({ t: 'sci', line: ln, kind: sci, body });
        continue;
      }
      out.push(kind === 'tableau' ? parseTableau(body, ln, diag) : parseCourbe(body, ln, diag));
      continue;
    }
    if (!t) {
      flushP();
      flushL();
      continue;
    }
    if (t === '@pause') {
      flushP();
      flushL();
      out.push({ t: 'pause', line: ln });
      continue;
    }
    const li = /^(?:[-•*]|(\d+)[.)])\s+(.*)$/.exec(t);
    if (li) {
      flushP();
      const ordered = li[1] !== undefined;
      if (!list || list.ordered !== ordered) {
        flushL();
        list = { line: ln, ordered, items: [] };
      }
      list.items.push(li[2] ?? '');
      continue;
    }
    flushL();
    if (!para) para = { line: ln, lines: [] };
    para.lines.push(t);
  }
  flushP();
  flushL();
  return out;
}
