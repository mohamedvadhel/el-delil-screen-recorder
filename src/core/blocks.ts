import { parseInline } from './inline';
import { compile, evalConst, ExprError } from './expr';
import { parseFigure } from './figure';
import type { Block, CurveItem, Diagnostic, MathRow, SignSlot, TableRow, VarPoint, VarValue } from './types';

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
  const its: CurveItem[] = [];
  let nf = 0;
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
        const a = items(v).map(evalConst);
        const [lo, hi] = a;
        if (a.length !== 2 || lo === undefined || hi === undefined || !(hi > lo))
          throw new ExprError(`intervalle ${k} invalide (écris « ${k}: min ; max »)`);
        if (k === 'x') x = [lo, hi];
        else y = [lo, hi];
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
        const f = its.findIndex((it) => it.t === 'fonction' && !it.dashed);
        if (f < 0) throw new ExprError('escalier : ajoute d’abord une ligne « fonction: … »');
        its.push({ t: 'escalier', u0, n, name: parts[1] || 'u', f });
      } else
        throw new ExprError(
          `type de ligne « ${m[1]} » inconnu (x, y, fonction, droite, point, escalier, grille, repere, pause)`
        );
    } catch (e) {
      diag.push({ line, severity: 'error', message: `Courbe : ${e instanceof Error ? e.message : String(e)}.` });
    }
  }
  return { t: 'courbe', line: start, x, y, grid, ortho, items: its };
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
    const g = /^@(tableau|courbe|graphe|figure)\b/i.exec(t);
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
      out.push(
        kind === 'tableau'
          ? parseTableau(body, ln, diag)
          : kind === 'figure'
            ? parseFigure(body, ln, diag)
            : parseCourbe(body, ln, diag)
      );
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
