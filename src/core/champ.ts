/**
 * Cartes de champ (bloc @champ) : lignes de champ de charges ponctuelles et d'aimants droits, intégrées pas à pas
 * le long du champ, équipotentielles tracées par la méthode des carrés (marching squares), lignes de champ
 * magnétique de fils rectilignes (courbes de niveau de Σ I ln r). TypeScript pur, sans DOM.
 */
import type { P2, PlotItem } from './diagram';
import { DiagError, get, params, type DiagItem } from './diagramme';
import { frn } from './diagram';
import type { Diagnostic } from './types';

export interface Source {
  q: number;
  x: number;
  y: number;
}

/** Lignes brisées réunies en un seul tracé, séparées par des points NaN. */
export const joinNaN = (lines: readonly P2[][]): P2[] => lines.flatMap((l): P2[] => [...l, [NaN, NaN]]);

/** Champ créé par des charges ponctuelles (constante de Coulomb prise égale à 1). */
export function field(src: readonly Source[], x: number, y: number): P2 {
  let ex = 0;
  let ey = 0;
  for (const s of src) {
    const dx = x - s.x;
    const dy = y - s.y;
    const r2 = dx * dx + dy * dy;
    const k = s.q / (r2 * Math.sqrt(r2));
    ex += k * dx;
    ey += k * dy;
  }
  return [ex, ey];
}

/** Potentiel créé par des charges ponctuelles. */
export function potential(src: readonly Source[], x: number, y: number): number {
  let v = 0;
  for (const s of src) v += s.q / Math.hypot(x - s.x, y - s.y);
  return v;
}

interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * Une ligne de champ à partir d'un point : pas constant le long de E (sens +1) ou de −E (sens −1),
 * arrêt près d'une charge de signe opposé, hors de la fenêtre élargie ou dans un obstacle (aimant).
 */
export function fieldLine(
  src: readonly Source[],
  start: P2,
  sign: 1 | -1,
  win: Box,
  inside: (p: P2) => boolean = () => false
): { pts: P2[]; end: Source | null } {
  const h = Math.max(win.x1 - win.x0, win.y1 - win.y0) / 400;
  const pts: P2[] = [start];
  let [x, y] = start;
  let left = !inside(start);
  const dir = (px: number, py: number): P2 => {
    const [ex, ey] = field(src, px, py);
    const n = Math.hypot(ex, ey) || 1;
    return [(sign * ex) / n, (sign * ey) / n];
  };
  const mx = (win.x1 - win.x0) * 0.25;
  const my = (win.y1 - win.y0) * 0.25;
  for (let i = 0; i < 3000; i++) {
    // Runge-Kutta d'ordre 2 sur la direction unitaire
    const [a, b] = dir(x, y);
    const [c, d] = dir(x + (h / 2) * a, y + (h / 2) * b);
    x += h * c;
    y += h * d;
    const p: P2 = [x, y];
    const isIn = inside(p);
    if (!left) {
      if (isIn) {
        pts.splice(0, pts.length, p);
        continue;
      }
      left = true;
    } else if (isIn) return { pts, end: null };
    pts.push(p);
    for (const s of src)
      if (Math.sign(s.q) === -sign && Math.hypot(x - s.x, y - s.y) < 2 * h)
        return { pts: [...pts, [s.x, s.y]], end: s };
    if (x < win.x0 - mx || x > win.x1 + mx || y < win.y0 - my || y > win.y1 + my) break;
  }
  return { pts, end: null };
}

/** Courbes de niveau f = level sur une grille (méthode des carrés), en lignes brisées. */
export function contour(f: (x: number, y: number) => number, win: Box, level: number, nx = 120, ny = 80): P2[][] {
  const segs: [P2, P2][] = [];
  const dx = (win.x1 - win.x0) / nx;
  const dy = (win.y1 - win.y0) / ny;
  const val: number[][] = [];
  for (let j = 0; j <= ny; j++) {
    const row: number[] = [];
    for (let i = 0; i <= nx; i++) row.push(f(win.x0 + i * dx, win.y0 + j * dy));
    val.push(row);
  }
  const at = (i: number, j: number): number => val[j]?.[i] ?? NaN;
  const lerp = (x0: number, y0: number, v0: number, x1: number, y1: number, v1: number): P2 => {
    const t = (level - v0) / (v1 - v0);
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = win.x0 + i * dx;
      const y = win.y0 + j * dy;
      const v = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      if (v.some((q) => !Number.isFinite(q))) continue;
      const c = [x, x + dx, x + dx, x];
      const r = [y, y, y + dy, y + dy];
      const hits: P2[] = [];
      for (let k = 0; k < 4; k++) {
        const a = v[k] ?? 0;
        const b = v[(k + 1) % 4] ?? 0;
        if (a < level !== b < level)
          hits.push(lerp(c[k] ?? 0, r[k] ?? 0, a, c[(k + 1) % 4] ?? 0, r[(k + 1) % 4] ?? 0, b));
      }
      // case ambiguë (4 croisements) : deux segments, sinon un
      for (let k = 0; k + 1 < hits.length; k += 2) {
        const p = hits[k] ?? [0, 0];
        const q = hits[k + 1] ?? [0, 0];
        // niveau atteint exactement en un coin : segment réduit à un point, ignoré
        if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1e-9 * dx) segs.push([p, q]);
      }
    }
  return chain(segs, (p) => `${Math.round(((p[0] - win.x0) / dx) * 1e4)},${Math.round(((p[1] - win.y0) / dy) * 1e4)}`);
}

/** Raccorde des segments bout à bout en lignes brisées (pour un pointillé régulier et un sens de parcours). */
export function chain(segs: readonly [P2, P2][], key: (p: P2) => string): P2[][] {
  const ends = new Map<string, number[]>();
  segs.forEach((sg, i) => {
    for (const p of sg) {
      const k = key(p);
      ends.set(k, [...(ends.get(k) ?? []), i]);
    }
  });
  const used = new Set<number>();
  const out: P2[][] = [];
  const grow = (line: P2[]): void => {
    for (;;) {
      const last = line[line.length - 1] ?? [0, 0];
      const next = (ends.get(key(last)) ?? []).find((i) => !used.has(i));
      if (next === undefined) return;
      used.add(next);
      const [a, b] = segs[next] ?? [last, last];
      line.push(key(a) === key(last) ? b : a);
    }
  };
  segs.forEach((sg, i) => {
    if (used.has(i)) return;
    used.add(i);
    const fwd: P2[] = [sg[0], sg[1]];
    grow(fwd);
    const back: P2[] = [sg[0]];
    grow(back);
    out.push([...back.slice(1).reverse(), ...fwd]);
  });
  return out;
}

const charge = (q: number, unit: string): string => {
  const a = Math.abs(q);
  return `${q < 0 ? '-' : '+'}${a === 1 ? '' : frn(a, 2)}${unit}`;
};

export function parseChamp(
  body: readonly { text: string; line: number }[],
  line: number,
  diag: Diagnostic[]
): DiagItem[] | null {
  const before = diag.length;
  const charges: Source[] = [];
  const magnets: { x: number; y: number; L: number; a: number }[] = [];
  const wires: Source[] = [];
  let title = '';
  let equi = false;
  let steps = false;
  let density = 12;
  let hw = 3;
  let hh = 2;
  for (const { text, line: ln } of body) {
    const t = text.trim();
    if (!t || t.startsWith('%')) continue;
    try {
      if (/^pause$/i.test(t)) {
        steps = true;
        continue;
      }
      if (/^[ée]quipotentielles$/i.test(t)) {
        equi = true;
        continue;
      }
      const m = /^([\wÀ-ÿ]+)\s*:\s*(.*)$/.exec(t);
      const key = (m?.[1] ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (key === 'titre') {
        title = m?.[2] ?? '';
        continue;
      }
      const p = params(m?.[2] ?? '');
      if (key === 'charge') {
        const q = get(p, 'q', 1);
        if (!q) throw new DiagError('Charge : q non nulle.');
        charges.push({ q, x: get(p, 'x', 0), y: get(p, 'y', 0) });
      } else if (key === 'aimant') {
        const L = get(p, 'l', 2);
        if (!(L > 0)) throw new DiagError('Aimant : longueur L > 0.');
        magnets.push({ x: get(p, 'x', 0), y: get(p, 'y', 0), L, a: (get(p, 'angle', 0) * Math.PI) / 180 });
      } else if (key === 'fil') {
        const I = get(p, 'i', 1);
        if (!I) throw new DiagError('Fil : intensité I non nulle (I > 0 : courant sortant du plan).');
        wires.push({ q: I, x: get(p, 'x', 0), y: get(p, 'y', 0) });
      } else if (key === 'lignes') {
        density = get(p, 'n', 8);
        if (!(density >= 2 && density <= 24)) throw new DiagError('Lignes : n entre 2 et 24 par unité de charge.');
      } else if (key === 'fenetre') {
        hw = get(p, 'x', 3);
        hh = get(p, 'y', 2);
        if (!(hw > 0 && hh > 0)) throw new DiagError('Fenêtre : demi-largeurs x > 0 et y > 0.');
      } else
        throw new DiagError(
          `Ligne de champ inconnue : « ${t} » (charge, aimant, fil, équipotentielles, lignes, fenetre, titre, pause).`
        );
    } catch (e) {
      if (!(e instanceof DiagError)) throw e;
      diag.push({ line: ln, severity: 'error', message: e.message });
    }
  }
  if (diag.length > before) return null;
  const electric = charges.length + magnets.length;
  if (!electric && !wires.length) {
    diag.push({ line, severity: 'error', message: 'Bloc de champ vide : charge, aimant ou fil.' });
    return null;
  }
  if (electric && wires.length) {
    diag.push({
      line,
      severity: 'error',
      message: 'Un bloc @champ décrit soit des charges ou aimants, soit des fils.'
    });
    return null;
  }
  if (charges.length && magnets.length) {
    diag.push({ line, severity: 'error', message: 'Un bloc @champ décrit soit des charges, soit des aimants.' });
    return null;
  }
  const win: Box = { x0: -hw, x1: hw, y0: -hh, y1: hh };
  const sources: PlotItem[] = [];
  const lines: PlotItem[] = [];
  const levels: PlotItem[] = [];
  const notes: string[] = [];
  const pause: PlotItem = { t: 'pause' };

  if (wires.length) {
    const A = (x: number, y: number): number =>
      wires.reduce((s, w) => s + w.q * Math.log(Math.hypot(x - w.x, y - w.y)), 0);
    // niveaux régulièrement espacés : la densité des lignes suit l'intensité du champ
    const vals: number[] = [];
    for (let i = 0; i <= 40; i++)
      for (let j = 0; j <= 40; j++)
        vals.push(A(win.x0 + ((win.x1 - win.x0) * i) / 40, win.y0 + ((win.y1 - win.y0) * j) / 40));
    const ok = vals.filter(Number.isFinite).sort((a, b) => a - b);
    const lo = ok[Math.floor(ok.length * 0.01)] ?? 0;
    const hi = ok[Math.floor(ok.length * 0.99)] ?? 0;
    const step = (wires.reduce((s, w) => s + Math.abs(w.q), 0) * 1.6) / density;
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step)
      for (const l of contour(A, win, v)) {
        // sens de B = e_z ∧ grad A (I > 0 : courant sortant, sens trigonométrique)
        const a = l[0] ?? [0, 0];
        const b = l[Math.min(2, l.length - 1)] ?? a;
        const e = 1e-4;
        const gx = (A(a[0] + e, a[1]) - A(a[0] - e, a[1])) / (2 * e);
        const gy = (A(a[0], a[1] + e) - A(a[0], a[1] - e)) / (2 * e);
        if (-gy * (b[0] - a[0]) + gx * (b[1] - a[1]) < 0) l.reverse();
        const len = l.reduce(
          (t, q, i) => (i ? t + Math.hypot(q[0] - (l[i - 1]?.[0] ?? 0), q[1] - (l[i - 1]?.[1] ?? 0)) : 0),
          0
        );
        lines.push({
          t: 'curve',
          pts: l,
          color: 3,
          style: 'line',
          arrows: len > Math.max(hw, hh) * 0.4 ? (len > 4 * Math.max(hw, hh) ? 2 : 1) : 0
        });
      }
    for (const w of wires)
      sources.push(
        { t: 'point', p: [w.x, w.y], color: 1 },
        { t: 'text', p: [w.x, w.y], text: w.q > 0 ? '\\odot' : '\\otimes', color: 1 }
      );
    notes.push('\\text{Fil seul : lignes circulaires ; } \\odot\\ \\text{courant sortant : sens trigonométrique}');
  } else {
    const src: Source[] = [...charges];
    const rects: { c: P2; u: P2; L: number; w: number }[] = [];
    for (const mg of magnets) {
      const u: P2 = [Math.cos(mg.a), Math.sin(mg.a)];
      const d = (mg.L / 2) * 0.9;
      src.push({ q: 1, x: mg.x + d * u[0], y: mg.y + d * u[1] }, { q: -1, x: mg.x - d * u[0], y: mg.y - d * u[1] });
      rects.push({ c: [mg.x, mg.y], u, L: mg.L, w: mg.L * 0.22 });
      const corner = (s: number, k: number): P2 => [
        mg.x + s * (mg.L / 2) * u[0] - k * mg.L * 0.11 * u[1],
        mg.y + s * (mg.L / 2) * u[1] + k * mg.L * 0.11 * u[0]
      ];
      sources.push(
        { t: 'area', pts: [corner(1, 1), corner(1, -1), corner(0, -1), corner(0, 1)], color: 3 },
        { t: 'area', pts: [corner(0, 1), corner(0, -1), corner(-1, -1), corner(-1, 1)], color: 2 },
        {
          t: 'curve',
          pts: [corner(1, 1), corner(1, -1), corner(-1, -1), corner(-1, 1), corner(1, 1)],
          color: 1,
          style: 'line'
        },
        { t: 'text', p: [mg.x + (mg.L / 4) * u[0], mg.y + (mg.L / 4) * u[1]], text: '\\mathrm{N}', color: 3 },
        { t: 'text', p: [mg.x - (mg.L / 4) * u[0], mg.y - (mg.L / 4) * u[1]], text: '\\mathrm{S}', color: 2 }
      );
    }
    const inside = (p: P2): boolean =>
      rects.some((r) => {
        const dx = p[0] - r.c[0];
        const dy = p[1] - r.c[1];
        return Math.abs(dx * r.u[0] + dy * r.u[1]) < r.L / 2 && Math.abs(-dx * r.u[1] + dy * r.u[0]) < r.w / 2;
      });
    const r0 = Math.max(hw, hh) / 60;
    const seed = (s: Source): P2[] => {
      const n = magnets.length ? density * 2 : Math.max(2, Math.round(density * Math.abs(s.q)));
      return Array.from({ length: n }, (_, k): P2 => {
        const a = ((k + 0.5) / n) * 2 * Math.PI;
        return [s.x + r0 * Math.cos(a), s.y + r0 * Math.sin(a)];
      });
    };
    const pos = src.filter((s) => s.q > 0);
    const neg = src.filter((s) => s.q < 0);
    const qp = pos.reduce((a, s) => a + s.q, 0);
    const qn = -neg.reduce((a, s) => a + s.q, 0);
    const add = (pts: P2[]): void => {
      if (pts.length < 3) return;
      const len = pts.reduce(
        (a, q, i) => (i ? a + Math.hypot(q[0] - (pts[i - 1]?.[0] ?? 0), q[1] - (pts[i - 1]?.[1] ?? 0)) : 0),
        0
      );
      lines.push({ t: 'curve', pts, color: 3, style: 'line', arrows: len > Math.max(hw, hh) * 1.6 ? 2 : 1 });
    };
    for (const s of pos) for (const p of seed(s)) add(fieldLine(src, p, 1, win, inside).pts);
    // charges négatives en excès : les lignes venues de l'infini, parcourues à rebours puis retournées
    if (magnets.length || qn > qp || !pos.length)
      for (const s of neg)
        for (const p of seed(s)) {
          const l = fieldLine(src, p, -1, win, inside);
          if (!l.end) add(l.pts.reverse());
        }
    for (const s of charges)
      sources.push({ t: 'point', p: [s.x, s.y], color: s.q > 0 ? 3 : 2, label: charge(s.q, 'q'), dir: [0.7, 0.7] });
    if (equi && charges.length) {
      const V = (x: number, y: number): number => potential(charges, x, y);
      const scale = Math.max(...charges.map((c) => Math.abs(c.q)));
      for (const v of [-2, -1, -0.5, -0.25, 0, 0.25, 0.5, 1, 2].map((k) => k * scale)) {
        if (v === 0 && qp !== qn) continue;
        const pts = joinNaN(contour(V, win, v));
        if (pts.length) levels.push({ t: 'curve', pts, color: 2, style: 'dash' });
      }
      notes.push('\\text{Équipotentielles (pointillés) : perpendiculaires aux lignes de champ}');
    }
    notes.unshift(
      magnets.length
        ? '\\text{Lignes de champ magnétique : sortent du pôle nord, rentrent par le pôle sud}'
        : '\\text{Lignes de champ électrique : des charges } + \\text{ vers les charges } -'
    );
  }
  const items: PlotItem[] = [...sources, ...(steps ? [pause] : []), ...lines];
  if (levels.length) items.push(...(steps ? [pause] : []), ...levels);
  const out: DiagItem[] = [
    {
      t: 'plot',
      plot: {
        title:
          title ||
          (wires.length
            ? 'Champ magnétique de fils rectilignes'
            : magnets.length
              ? 'Champ d’un aimant droit'
              : 'Champ électrique de charges ponctuelles'),
        x: { min: win.x0, max: win.x1, label: 'x', ticks: [] },
        y: { min: win.y0, max: win.y1, label: 'y', ticks: [] },
        items,
        equal: true,
        bare: true
      }
    }
  ];
  for (const n of notes) out.push({ t: 'note', tex: n });
  return out;
}
