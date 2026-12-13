/**
 * Schémas de mécanique (bloc @mecanique) : support (sol, plan incliné, mur, plafond, astre), solide ou bille,
 * ressort, pendule, forces placées à leur point d'application, vitesse, repère, trajectoire d'un projectile
 * avec chronophotographie, satellite sur son orbite.
 * TypeScript pur, sans DOM : la scène calculée ici est tracée par src/render/scene.ts.
 */
import { add, bounds, dir, mul, perp, sub, unit, type Ink, type Pt, type SceneItem } from './scene';
import type { Diagnostic } from './types';

type Support = 'sol' | 'plan' | 'mur' | 'plafond' | 'aucun' | 'astre';

export interface Mecanique {
  items: SceneItem[];
}

/** Forces reconnues (en plus d'une direction en degrés). */
export const FORCES = ['poids', 'reaction', 'frottement', 'tension', 'poussee', 'gravitation'] as const;
const FORCE_ALIAS: Record<string, (typeof FORCES)[number]> = {
  poids: 'poids',
  reaction: 'reaction',
  réaction: 'reaction',
  frottement: 'frottement',
  frottements: 'frottement',
  tension: 'tension',
  rappel: 'tension',
  poussee: 'poussee',
  poussée: 'poussee',
  archimede: 'poussee',
  archimède: 'poussee',
  gravitation: 'gravitation',
  attraction: 'gravitation'
};
const MOVES: Record<string, 'avant' | 'arriere' | 'haut' | 'bas'> = {
  droite: 'avant',
  monte: 'avant',
  gauche: 'arriere',
  descend: 'arriere',
  haut: 'haut',
  bas: 'bas'
};

/** Dimensions du solide (unités du schéma). */
const BOX: Pt = [1.4, 0.9];
const BALL = 0.4;

class MecaError extends Error {}

const num = (s: string | undefined, what: string): number => {
  const v = Number((s ?? '').trim().replace(',', '.'));
  if (!Number.isFinite(v)) throw new MecaError(`${what} : nombre attendu, « ${(s ?? '').trim()} » reçu.`);
  return v;
};
const fields = (s: string): string[] => s.split('|').map((x) => x.trim());

interface Config {
  support: Support;
  angle: number;
  angleLabel: string;
  astre: string;
  solide: { name: string; bille: boolean } | null;
  ressort: string | null;
  fil: { theta: number; label: string } | null;
  move: 'avant' | 'arriere' | 'haut' | 'bas' | null;
  traj: { v0: number; a: number; h0: number } | null;
  chrono: number;
  satellite: { name: string; r: number; a: number } | null;
}

/** Géométrie commune aux forces : centre d'inertie, contact, sens du mouvement, ancrage. */
interface Body {
  G: Pt;
  C: Pt | null;
  along: Pt;
  /** Point d'attache du fil ou du ressort sur le solide, et direction vers son ancrage. */
  tie: { at: Pt; to: Pt } | null;
  center: Pt | null;
  scale: number;
  origin: Pt;
  ex: Pt;
}

/** Ressort en zigzag de a à b. */
function spring(a: Pt, b: Pt): Pt[] {
  const d = sub(b, a);
  const L = Math.hypot(d[0], d[1]);
  const u = unit(d);
  const n = perp(u);
  const end = Math.min(0.3, L * 0.12);
  const out: Pt[] = [a, add(a, mul(u, end))];
  const turns = 9;
  for (let i = 0; i < turns; i++) {
    const t = end + ((L - 2 * end) * (i + 0.5)) / turns;
    out.push(add(add(a, mul(u, t)), mul(n, i % 2 ? -0.22 : 0.22)));
  }
  out.push(add(a, mul(u, L - end)), b);
  return out;
}

/** Hachures d'une paroi de p à q, côté `side` (vecteur unitaire). */
function wall(p: Pt, q: Pt, side: Pt): SceneItem[] {
  const out: SceneItem[] = [{ t: 'path', pts: [p, q], style: 'line', color: 1 }];
  const d = sub(q, p);
  const L = Math.hypot(d[0], d[1]);
  const u = unit(d);
  const pts: Pt[] = [];
  for (let s = 0.15; s < L; s += 0.3) {
    const a = add(p, mul(u, s));
    pts.push(a, add(add(a, mul(side, 0.25)), mul(u, -0.2)));
  }
  out.push({ t: 'path', pts, style: 'hatch', color: 1 });
  return out;
}

/** Rectangle du solide : contact au milieu du bas, côté `u` (le long du support) et `n` (vers le haut du solide). */
function box(C: Pt, u: Pt, n: Pt): Pt[] {
  const [w, h] = BOX;
  const a = add(C, mul(u, -w / 2));
  return [a, add(a, mul(u, w)), add(add(a, mul(u, w)), mul(n, h)), add(a, mul(n, h))];
}

function build(cfg: Config, items: SceneItem[]): Body {
  const sol = cfg.solide;
  const r = sol?.bille ? BALL : BOX[1] / 2;
  const solid = (C: Pt, u: Pt, n: Pt): Pt => {
    const G = add(C, mul(n, r));
    if (sol?.bille) items.push({ t: 'circle', c: G, r: BALL, style: 'line', color: 1 });
    else if (sol) items.push({ t: 'path', pts: box(C, u, n), closed: true, style: 'line', color: 1 });
    // nom à côté du solide (son centre reçoit les forces)
    const corner = sol?.bille
      ? mul(add(n, mul(u, -1)), BALL * 0.75 + 0.3)
      : add(mul(n, r + 0.3), mul(u, -BOX[0] / 2 - 0.1));
    if (sol?.name) items.push({ t: 'label', p: add(G, corner), text: sol.name, color: 1 });
    return G;
  };
  const fwd = cfg.move === 'arriere' ? -1 : 1;
  switch (cfg.support) {
    case 'sol': {
      items.push(...wall([-3, 0], [3, 0], [0, -1]));
      const G = solid([0, 0], [1, 0], [0, 1]);
      return { G, C: [0, 0], along: [fwd, 0], tie: null, center: null, scale: 1, origin: [-4, -1.2], ex: [1, 0] };
    }
    case 'mur': {
      items.push(...wall([0, 0], [6, 0], [0, -1]), ...wall([0, 2.2], [0, 0], [-1, 0]));
      const G = solid([4, 0], [1, 0], [0, 1]);
      let tie: Body['tie'] = null;
      if (cfg.ressort !== null) {
        const at: Pt = [4 - (sol?.bille ? BALL : BOX[0] / 2), r];
        items.push({ t: 'path', pts: spring([0, r], at), style: 'line', color: 2 });
        if (cfg.ressort) items.push({ t: 'label', p: [0.7, r + 0.55], text: cfg.ressort, color: 2 });
        tie = { at, to: [-1, 0] };
      }
      return { G, C: [4, 0], along: [fwd, 0], tie, center: null, scale: 1, origin: [-1.4, -1.2], ex: [1, 0] };
    }
    case 'plan': {
      const L = 6.5;
      const u = dir(cfg.angle);
      const n = perp(u);
      const T = mul(u, L);
      items.push({ t: 'path', pts: [[0, 0], T, [T[0], 0]], closed: true, style: 'line', color: 1 });
      items.push(...wall([-0.6, 0], [T[0] + 0.6, 0], [0, -1]).slice(1));
      items.push({
        t: 'arc',
        c: [0, 0],
        r: 1.3,
        a0: 0,
        a1: (cfg.angle * Math.PI) / 180,
        label: cfg.angleLabel,
        color: 1
      });
      const C = mul(u, L * 0.55);
      const G = solid(C, u, n);
      let tie: Body['tie'] = null;
      if (cfg.ressort !== null) {
        const top = add(T, mul(u, -0.05));
        items.push(...wall(top, add(top, mul(n, 1.3)), u));
        const at = add(add(C, mul(u, sol?.bille ? BALL : BOX[0] / 2)), mul(n, r));
        const anchor = add(top, mul(n, r));
        items.push({ t: 'path', pts: spring(anchor, at), style: 'line', color: 2 });
        if (cfg.ressort)
          items.push({ t: 'label', p: add(mul(add(anchor, at), 0.5), mul(n, 0.55)), text: cfg.ressort, color: 2 });
        tie = { at, to: u };
      }
      const down = cfg.move === 'arriere';
      return {
        G,
        C,
        along: mul(u, fwd),
        tie,
        center: null,
        scale: 1,
        origin: down ? T : [0, 0],
        ex: down ? mul(u, -1) : u
      };
    }
    case 'plafond': {
      items.push(...wall([-2, 0], [2, 0], [0, 1]));
      if (cfg.fil) {
        const l = 3.2;
        const th = (cfg.fil.theta * Math.PI) / 180;
        const P: Pt = [l * Math.sin(th), -l * Math.cos(th)];
        items.push({
          t: 'path',
          pts: [
            [0, 0],
            [0, -l - 0.4]
          ],
          style: 'dash',
          color: 1
        });
        items.push({ t: 'path', pts: [[0, 0], P], style: 'line', color: 1 });
        if (th)
          items.push({
            t: 'arc',
            c: [0, 0],
            r: 1.2,
            a0: Math.min(-Math.PI / 2, -Math.PI / 2 + th),
            a1: Math.max(-Math.PI / 2, -Math.PI / 2 + th),
            label: cfg.fil.label,
            color: 1
          });
        items.push({ t: 'circle', c: P, r: BALL, style: 'line', color: 1 });
        if (sol?.name) items.push({ t: 'label', p: add(P, [0.75, 0]), text: sol.name, color: 1 });
        const toO = unit(mul(P, -1));
        const along: Pt = cfg.move === 'arriere' ? [-Math.cos(th), -Math.sin(th)] : [Math.cos(th), Math.sin(th)];
        return {
          G: P,
          C: null,
          along,
          tie: { at: add(P, mul(toO, BALL)), to: toO },
          center: null,
          scale: 1,
          origin: [0, 0],
          ex: [1, 0]
        };
      }
      const top = -2.6;
      items.push({ t: 'path', pts: spring([0, 0], [0, top]), style: 'line', color: 2 });
      if (cfg.ressort) items.push({ t: 'label', p: [-0.7, top / 3], text: cfg.ressort, color: 2 });
      const G = solid([0, top], [-1, 0], [0, -1]);
      return {
        G,
        C: null,
        along: cfg.move === 'haut' ? [0, 1] : [0, -1],
        tie: { at: [0, top], to: [0, 1] },
        center: null,
        scale: 1,
        origin: [1.8, top],
        ex: [0, -1]
      };
    }
    case 'astre': {
      items.push({ t: 'circle', c: [0, 0], r: 1, style: 'line', color: 1 });
      if (cfg.astre) items.push({ t: 'label', p: [0, 0], text: cfg.astre, color: 1 });
      const s = cfg.satellite ?? { name: '', r: 2.8, a: 40 };
      const S = mul(dir(s.a), s.r);
      items.push({ t: 'circle', c: [0, 0], r: s.r, style: 'dash', color: 1 });
      items.push({ t: 'circle', c: S, r: 0.16, style: 'fill', color: 1 });
      if (s.name) items.push({ t: 'label', p: add(S, mul(dir(s.a), 0.5)), text: s.name, color: 1 });
      const to = unit(mul(S, -1));
      return {
        G: S,
        C: null,
        along: mul(perp(unit(S)), cfg.move === 'arriere' ? -1 : 1),
        tie: null,
        center: to,
        scale: 1,
        origin: [0, 0],
        ex: [1, 0]
      };
    }
    case 'aucun': {
      if (cfg.traj) return projectile(cfg, items);
      const G = sol ? solid([0, -r], [1, 0], [0, 1]) : ([0, 0] as Pt);
      const along: Pt = cfg.move === 'haut' ? [0, 1] : cfg.move === 'bas' ? [0, -1] : [fwd, 0];
      return { G, C: null, along, tie: null, center: null, scale: 1, origin: [-2.2, -1.2], ex: [1, 0] };
    }
  }
}

/** Trajectoire parabolique (g = 9,8 m/s²) : repère, vecteur vitesse initiale, sommet, portée, positions successives. */
function projectile(cfg: Config, items: SceneItem[]): Body {
  const { v0, a, h0 } = cfg.traj ?? { v0: 1, a: 45, h0: 0 };
  const g = 9.8;
  const vx = v0 * Math.cos((a * Math.PI) / 180);
  const vy = v0 * Math.sin((a * Math.PI) / 180);
  const T = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
  const at = (t: number): Pt => [vx * t, h0 + vy * t - (g * t * t) / 2];
  const range = Math.max(at(T)[0], 1e-6);
  const ts = vy > 0 ? vy / g : 0;
  const top = at(ts);
  const k = Math.max(range, top[1]) / 7;
  items.push({ t: 'vec', a: [0, 0], b: [range * 1.12 + k, 0], label: 'x', color: 1 });
  items.push({ t: 'vec', a: [0, 0], b: [0, Math.max(top[1], h0) * 1.2 + k], label: 'y', color: 1 });
  items.push({ t: 'dot', p: [0, 0], label: 'O', dir: [-1, -1], color: 1 });
  const pts: Pt[] = Array.from({ length: 81 }, (_, i) => at((T * i) / 80));
  items.push({ t: 'path', pts, style: 'line', color: 2 });
  const start = at(0);
  items.push({ t: 'vec', a: start, b: add(start, mul(dir(a), 2.2 * k)), label: '\\vec{v}_0', color: 3 });
  if (a > 0 && a < 90)
    items.push({ t: 'arc', c: start, r: 1.1 * k, a0: 0, a1: (a * Math.PI) / 180, label: '\\alpha', color: 3 });
  if (vy > 0) {
    items.push({ t: 'path', pts: [[top[0], 0], top, [0, top[1]]], style: 'dash', color: 1 });
    items.push({ t: 'dot', p: top, label: 'S', dir: [0, 1], color: 1 });
  }
  items.push({ t: 'dot', p: [range, 0], label: 'P', dir: [0.4, -1], color: 1 });
  if (cfg.chrono > 0)
    for (let i = 0; i <= cfg.chrono; i++)
      items.push({ t: 'circle', c: at((T * i) / cfg.chrono), r: 0.12 * k, style: 'fill', color: 2 });
  return { G: top, C: null, along: [1, 0], tie: null, center: null, scale: k, origin: [0, 0], ex: [1, 0] };
}

const color = (s: string | undefined, d: Ink): Ink => (s === '1' || s === '2' || s === '3' ? (Number(s) as Ink) : d);

/** Analyse du corps d'un bloc @mecanique ; renvoie null (et des diagnostics) si le schéma est faux. */
export function parseMecanique(
  body: readonly { text: string; line: number }[],
  line: number,
  diag: Diagnostic[]
): Mecanique | null {
  const before = diag.length;
  const cfg: Config = {
    support: 'aucun',
    angle: 30,
    angleLabel: '\\alpha',
    astre: '',
    solide: null,
    ressort: null,
    fil: null,
    move: null,
    traj: null,
    chrono: 0,
    satellite: null
  };
  const later: { key: string; val: string; line: number }[] = [];
  let explicit = false;
  for (const { text, line: ln } of body) {
    const t = text.trim();
    if (!t || t.startsWith('%')) continue;
    if (/^pause$/i.test(t)) {
      later.push({ key: 'pause', val: '', line: ln });
      continue;
    }
    const m = /^([\wÀ-ÿ]+)\s*:\s*(.*)$/.exec(t);
    const key = (m?.[1] ?? '').toLowerCase();
    const val = (m?.[2] ?? '').trim();
    const [f0 = '', f1, f2] = fields(val);
    try {
      switch (key) {
        case 'support': {
          const [kind = '', arg] = f0.split(/\s+/);
          const k = kind.toLowerCase();
          if (!['sol', 'plan', 'mur', 'plafond', 'aucun', 'astre'].includes(k))
            throw new MecaError(`Support inconnu « ${kind} » : sol, plan 30, mur, plafond, astre ou aucun.`);
          cfg.support = k as Support;
          explicit = true;
          if (k === 'plan') {
            cfg.angle = num(arg ?? '30', 'Angle du plan');
            if (!(cfg.angle > 0 && cfg.angle < 80)) throw new MecaError('Angle du plan : entre 0 et 80 degrés.');
            if (f1) cfg.angleLabel = f1;
          }
          if (k === 'astre') cfg.astre = f1 ?? arg ?? '';
          break;
        }
        case 'solide':
          cfg.solide = { name: f0, bille: /^bille$/i.test(f1 ?? '') };
          break;
        case 'ressort':
          cfg.ressort = f0;
          break;
        case 'fil':
        case 'pendule':
          cfg.fil = { theta: num(f0 || '0', 'Angle du pendule'), label: f1 ?? '\\theta' };
          if (Math.abs(cfg.fil.theta) > 80) throw new MecaError('Angle du pendule : entre −80 et 80 degrés.');
          if (!explicit) cfg.support = 'plafond';
          break;
        case 'mouvement': {
          const mv = MOVES[f0.toLowerCase()];
          if (!mv) throw new MecaError(`Mouvement inconnu « ${f0} » : droite, gauche, monte, descend, haut ou bas.`);
          cfg.move = mv;
          break;
        }
        case 'trajectoire': {
          const [v0, a, h0] = val.split(';');
          cfg.traj = {
            v0: num(v0, 'Vitesse initiale'),
            a: num(a ?? '45', 'Angle de tir'),
            h0: num(h0 ?? '0', 'Hauteur')
          };
          if (!(cfg.traj.v0 > 0)) throw new MecaError('Vitesse initiale : nombre positif.');
          if (cfg.traj.h0 < 0 || cfg.traj.a <= -90 || cfg.traj.a >= 90)
            throw new MecaError('Tir : angle entre −90 et 90 degrés, hauteur positive.');
          if (!explicit) cfg.support = 'aucun';
          break;
        }
        case 'chrono':
          cfg.chrono = Math.round(num(f0, 'Nombre de positions'));
          if (cfg.chrono < 1 || cfg.chrono > 40) throw new MecaError('Chronophotographie : de 1 à 40 positions.');
          break;
        case 'satellite':
          cfg.satellite = { name: f0, r: num(f1 ?? '2.8', 'Rayon de l’orbite'), a: num(f2 ?? '40', 'Position') };
          if (cfg.satellite.r <= 1.2 || cfg.satellite.r > 8)
            throw new MecaError('Rayon de l’orbite : entre 1,2 et 8 (astre de rayon 1).');
          if (!explicit) cfg.support = 'astre';
          break;
        case 'force':
        case 'vitesse':
        case 'acceleration':
        case 'accélération':
        case 'repere':
        case 'repère':
          later.push({ key, val, line: ln });
          break;
        default:
          throw new MecaError(
            `Ligne de mécanique inconnue : « ${t} » (support, solide, ressort, fil, mouvement, force, vitesse, acceleration, repere, trajectoire, chrono, satellite, pause).`
          );
      }
    } catch (e) {
      if (!(e instanceof MecaError)) throw e;
      diag.push({ line: ln, severity: 'error', message: e.message });
    }
  }
  if (cfg.ressort !== null && !['mur', 'plafond', 'plan'].includes(cfg.support))
    diag.push({ line, severity: 'error', message: 'Ressort : support « mur », « plafond » ou « plan ».' });
  if (cfg.fil && cfg.support !== 'plafond')
    diag.push({ line, severity: 'error', message: 'Pendule : support « plafond ».' });
  if (cfg.traj && cfg.support !== 'aucun')
    diag.push({ line, severity: 'error', message: 'Trajectoire : sans support (« support: aucun »).' });
  if (diag.length > before) return null;

  const items: SceneItem[] = [];
  const b = build(cfg, items);
  const L = 1.5 * b.scale;
  for (const { key, val, line: ln } of later) {
    try {
      if (key === 'pause') {
        items.push({ t: 'pause' });
        continue;
      }
      const [f0 = '', f1 = '', f2, f3] = fields(val);
      if (key === 'repere' || key === 'repère') {
        const [x = 'x', y = 'y'] = f0 ? f0.split(';').map((s) => s.trim()) : [];
        const len = 2.2 * b.scale;
        items.push({ t: 'vec', a: b.origin, b: add(b.origin, mul(b.ex, len)), label: x, color: 1 });
        items.push({ t: 'vec', a: b.origin, b: add(b.origin, mul(perp(b.ex), len)), label: y, color: 1 });
        items.push({ t: 'dot', p: b.origin, label: f1 || 'O', dir: mul(add(b.ex, perp(b.ex)), -0.7), color: 1 });
        continue;
      }
      if (key === 'vitesse') {
        items.push({
          t: 'vec',
          a: b.G,
          b: add(b.G, mul(b.along, L * num(f1 || '1', 'Longueur'))),
          label: f0 || '\\vec{v}',
          color: color(f2, 3)
        });
        continue;
      }
      if (key !== 'force') {
        const d = b.center ?? b.along;
        items.push({
          t: 'vec',
          a: b.G,
          b: add(b.G, mul(d, L * num(f1 || '1', 'Longueur'))),
          label: f0 || '\\vec{a}',
          color: color(f2, 3)
        });
        continue;
      }
      const kind = FORCE_ALIAS[f1.toLowerCase()];
      let at = b.G;
      let d: Pt;
      if (!kind) {
        if (!f1)
          throw new MecaError(
            'Force : « force: nom | poids » (poids, reaction, frottement, tension, poussee, gravitation ou angle en degrés).'
          );
        d = dir(num(f1, `Force « ${f0} » : type inconnu ; direction`));
      } else if (kind === 'poids') d = [0, -1];
      else if (kind === 'poussee') d = [0, 1];
      else if (kind === 'reaction' || kind === 'frottement') {
        if (!b.C) throw new MecaError(`Force « ${f0} » : pas de contact avec un support (sol, plan, mur).`);
        at = b.C;
        d = kind === 'reaction' ? perp(cfg.support === 'plan' ? dir(cfg.angle) : [1, 0]) : mul(b.along, -1);
      } else if (kind === 'tension') {
        if (!b.tie) throw new MecaError(`Force « ${f0} » : pas de fil ni de ressort.`);
        at = b.tie.at;
        d = b.tie.to;
      } else {
        if (!b.center) throw new MecaError(`Force « ${f0} » : gravitation autour d’un astre seulement.`);
        d = b.center;
      }
      items.push({
        t: 'vec',
        a: at,
        b: add(at, mul(d, L * num(f2 || '1', 'Longueur'))),
        label: f0,
        color: color(f3, 2)
      });
    } catch (e) {
      if (!(e instanceof MecaError)) throw e;
      diag.push({ line: ln, severity: 'error', message: e.message });
    }
  }
  if (diag.length > before) return null;
  if (!items.length || !Number.isFinite(bounds(items)[0])) {
    diag.push({ line, severity: 'error', message: 'Schéma vide : écrire au moins « support: » ou « solide: ».' });
    return null;
  }
  return { items };
}
