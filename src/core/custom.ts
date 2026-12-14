import type { Animation, AnimModel, Params, ParamSpec } from './anim';
import { formula, reserved } from './expr';
import type { Pt, SceneItem } from './scene';
import type { Diagnostic } from './types';
import { param } from './param';

type Row = { text: string; line: number };
type Rule = { id: string; value: (scope: Params) => number; line: number; positive: boolean };
const limit = 1e6;
function numeric(s: string) {
  if (!/^[+-]?(?:\d+[.,]?\d*|[.,]\d+)(?:e[+-]?\d+)?$/.test(s) || Math.abs(Number(s.replace(',', '.'))) > limit)
    throw Error('Nombre invalide ou hors limites');
  return Number(s.replace(',', '.'));
}
function unit(s: string) {
  if (!/^[a-zA-ZµΩ°²³/·⁻¹]{0,10}$/.test(s)) throw Error('Unité invalide');
  return s;
}
const samples = (duration: number) => Array.from({ length: 101 }, (_, i) => (duration * i) / 100);
export function parseCustom(body: readonly Row[], line: number, diag: Diagnostic[]): Animation | null {
  let at = line;
  try {
    const rows = body.filter((r) => r.text.trim() && !r.text.trim().startsWith('%'));
    if (rows.length > 40) throw Error('40 lignes maximum');
    const names = new Set(['t']);
    const points = new Set<string>();
    const params: ParamSpec[] = [];
    const rules: Rule[] = [];
    const objects: ((s: Params) => SceneItem)[] = [];
    const handles: NonNullable<AnimModel['handles']> = [];
    const def: Params = {};
    let title = 'Simulation libre',
      duration = 0,
      checkpoint: number | undefined,
      measure = '',
      units = '',
      courbe = true;
    let trace: ((s: Params) => Pt) | undefined;
    const seen = new Set<string>();
    const define = (id: string, value: Rule['value'], positive = false) => {
      if (!/^[a-z]{1,10}$/.test(id) || names.has(id) || reserved(id))
        throw Error('Nom réservé, invalide ou déjà défini « ' + id + ' »');
      names.add(id);
      rules.push({ id, value, line: at, positive });
    };
    const compile = (s: string) => formula(s, names);
    const ref = (id: string) => {
      if (!points.has(id)) throw Error('Point inconnu « ' + id + ' »');
      const key = id.toLowerCase();
      return (s: Params): Pt => [s['x' + key] ?? NaN, s['y' + key] ?? NaN];
    };
    for (const r of rows) {
      at = r.line;
      if (r.text.length > 240 || /[\r\n]/.test(r.text)) throw Error('Ligne trop longue ou invalide');
      const match = /^([a-zéè]+)\s*:\s*(.+)$/i.exec(r.text.trim());
      if (!match) throw Error('Directive attendue');
      const key = (match[1] ?? '').toLowerCase().replace(/[éè]/g, 'e');
      const fields = (match[2] ?? '').split(';').map((x) => x.trim());
      const [a = '', b = '', c = '', d = '', e = '', f = ''] = fields;
      function count(min: number, max = min) {
        if (fields.length < min || fields.length > max || fields.some((x) => !x))
          throw Error('Champs incorrects pour ' + key);
      }
      if (['modele', 'titre', 'duree', 'repere', 'mesure', 'courbe', 'trace'].includes(key)) {
        if (seen.has(key)) throw Error('Directive répétée « ' + key + ' »');
        seen.add(key);
      }
      switch (key) {
        case 'modele':
          count(1);
          if (a.toLowerCase() !== 'libre') throw Error('Modèle libre attendu');
          break;
        case 'titre':
          count(1);
          if (!/^[\p{L}][\p{L}\p{N} ’'(),.−+–-]{0,69}$/u.test(a)) throw Error('Titre court en texte simple attendu');
          title = a;
          break;
        case 'duree':
          count(1);
          duration = numeric(a);
          if (duration < 0.1 || duration > 120) throw Error('Durée de 0,1 à 120 secondes attendue');
          break;
        case 'repere':
          count(1);
          checkpoint = numeric(a);
          break;
        case 'courbe':
          count(1);
          if (!/^(oui|non)$/i.test(a)) throw Error('Courbe oui ou non attendue');
          courbe = a.toLowerCase() === 'oui';
          break;
        case 'param': {
          count(5, 6);
          const min = numeric(b),
            max = numeric(c),
            step = numeric(d),
            initial = numeric(e);
          if (
            params.length >= 6 ||
            min >= max ||
            step < 0.0001 ||
            step > max - min ||
            initial < min ||
            initial > max ||
            Math.abs((initial - min) / step - Math.round((initial - min) / step)) > 1e-5
          )
            throw Error('Vérifie les bornes, le pas et la valeur initiale des six paramètres maximum');
          if (!/^[a-z]{1,10}$/.test(a) || names.has(a) || reserved(a)) throw Error('Paramètre invalide ou déjà défini');
          names.add(a);
          params.push(param(a, a, unit(f), min, max, step, initial));
          def[a] = initial;
          break;
        }
        case 'relation':
        case 'mesure':
          count(2, key === 'mesure' ? 3 : 2);
          define(a, compile(b));
          if (key === 'mesure') {
            measure = a;
            units = unit(c);
          }
          break;
        case 'point':
        case 'liaison': {
          const polar = key === 'liaison';
          count(polar ? 4 : 3);
          if (!/^[A-Z]$/.test(a) || points.has(a) || points.size >= 10)
            throw Error('Chaque point doit avoir une lettre majuscule distincte (10 maximum)');
          const suffix = a.toLowerCase();
          if (polar) {
            const origin = ref(b),
              radius = compile(c),
              angle = compile(d);
            define('x' + suffix, (s) => (radius(s) < 0 ? NaN : origin(s)[0] + radius(s) * Math.cos(angle(s))));
            define('y' + suffix, (s) => origin(s)[1] + radius(s) * Math.sin(angle(s)));
          } else {
            const x = compile(b),
              y = compile(c);
            define('x' + suffix, x);
            define('y' + suffix, y);
            const horizontal = params.some((p) => p.id === b),
              vertical = params.some((p) => p.id === c);
            if ((horizontal || vertical) && !handles.some((h) => h.id === (horizontal ? b : c))) {
              const id = horizontal ? b : c;
              handles.push({
                id,
                point: (p) => {
                  const s = run(0, p);
                  return [s['x' + suffix] ?? 0, s['y' + suffix] ?? 0];
                },
                value: (q) => (horizontal ? q[0] : q[1]),
                ...(horizontal && vertical && b !== c ? { second: { id: c, value: (q: Pt) => q[1] } } : {})
              });
            }
          }
          points.add(a);
          const position = ref(a);
          if (polar) {
            const origin = ref(b);
            objects.push((s) => ({ t: 'path', pts: [origin(s), position(s)], style: 'line', color: 1 }));
          }
          const color = points.size % 2 ? 2 : 3;
          const offset = points.size % 2 ? 1 : -1;
          objects.push((s) => ({ t: 'dot', p: position(s), dir: [offset, 0.9], label: a, color }));
          break;
        }
        case 'trace':
          count(1);
          trace = ref(a);
          break;
        case 'segment':
        case 'vecteur':
        case 'cercle': {
          count(2);
          const start = ref(a);
          if (key === 'cercle') {
            const id = 'rayon' + objects.length;
            rules.push({ id, value: compile(b), line: at, positive: true });
            objects.push((s) => ({ t: 'circle', c: start(s), r: s[id] ?? 0, color: 1, style: 'dash' }));
          } else {
            const end = ref(b);
            objects.push((s) =>
              key === 'segment'
                ? { t: 'path', pts: [start(s), end(s)], style: 'line', color: 1 }
                : { t: 'vec', a: start(s), b: end(s), color: 3 }
            );
          }
          break;
        }
        default:
          throw Error('Directive inconnue « ' + key + ' »');
      }
    }
    at = line;
    if (!seen.has('modele') || !duration || !measure || !points.size)
      throw Error('Il faut modele: libre, duree, au moins un point et une mesure');
    if (checkpoint !== undefined && (checkpoint < 0 || checkpoint > duration)) throw Error('Repère hors de la durée');
    function run(t: number, p: Params) {
      const scope: Params = { ...def, ...p, t };
      for (const rule of rules) {
        const v = rule.value(scope);
        if (!Number.isFinite(v) || Math.abs(v) > limit || (rule.positive && v < 0)) {
          at = rule.line;
          throw Error('Valeur non définie ou hors limites pour ' + rule.id + ' à t = ' + Number(t.toFixed(4)));
        }
        scope[rule.id] = v;
      }
      return scope;
    }
    const grid = samples(duration);
    const times = [...grid];
    if (checkpoint !== undefined) times.push(checkpoint);
    const validate = (p: Params) => {
      for (const spec of params) {
        const n = ((p[spec.id] ?? spec.def) - spec.min) / spec.step;
        if (Math.abs(n - Math.round(n)) > 1e-5) throw Error('Pas incorrect pour ' + spec.id);
      }
      for (const t of times) run(t, p);
    };
    validate(def);
    const y = (t: number, p: Params) => {
      try {
        return run(t, p)[measure] ?? NaN;
      } catch {
        return NaN;
      }
    };
    // Coordonnées à temps fixes, réutilisées pour la lecture, le retour en arrière et les changements de cadre.
    let last: Params | undefined;
    let trail: Pt[] = [];
    function trajectory(t: number, p: Params, current: Params): SceneItem[] {
      const position = trace;
      if (!position || t === 0) return [];
      if (!last || params.some((q) => last?.[q.id] !== p[q.id])) {
        trail = grid.map((time) => position(run(time, p)));
        last = { ...p };
      }
      const pts = trail.slice(0, Math.ceil((t * 100) / duration));
      pts.push(position(current));
      return [{ t: 'path', style: 'line', color: 3, pts }];
    }
    const model: AnimModel = {
      id: 'libre',
      title,
      params,
      handles,
      tmax: () => duration,
      definition: rows.map((r) => r.text.trim()),
      validate,
      ...(checkpoint === undefined ? {} : { checkpoint: () => ({ t: checkpoint ?? 0, label: 'Repère' }) }),
      curve: {
        label: measure,
        unit: units,
        y,
        marks: () => [],
        range: (p) => {
          const values = times.map((t) => y(t, p));
          const lo = Math.min(0, ...values),
            hi = Math.max(0, ...values),
            margin = Math.max(0.01, (hi - lo) * 0.1);
          return [lo - margin, hi + margin];
        }
      },
      scene(t, p) {
        try {
          const scope = run(t, p);
          return [...trajectory(t, p, scope), ...objects.map((draw) => draw(scope))];
        } catch {
          return [{ t: 'label', p: [0, 0], text: '\\text{Valeur indéfinie}', color: 3 }];
        }
      },
      readout: (t, p) => [
        ['t', t, 's'],
        [measure, y(t, p), units]
      ]
    };
    return { model, params: def, courbe };
  } catch (e) {
    diag.push({ line: at, severity: 'error', message: e instanceof Error ? e.message : 'Animation libre invalide' });
    return null;
  }
}

export function customSource({ model, params }: Animation) {
  return (
    model.definition
      ?.map((row) => {
        const match = /^param\s*:\s*([a-z]+)\s*;/i.exec(row);
        if (!match) return row;
        const fields = row.split(';');
        fields[4] = ' ' + String(params[match[1] ?? '']) + (fields.length > 5 ? ' ' : '');
        return fields.join(';');
      })
      .join('\n') ?? ''
  );
}

// Même validation pour le collage et la relecture d’un fichier.
export function customAnimation(source: string): Animation {
  if (source.length > 12000) throw Error('Description trop longue');
  const rows = source
    .trim()
    .split(/\r?\n/)
    .map((text, i) => ({ text, line: i + 1 }));
  if (rows[0]?.text.trim() === '@animation' && rows.at(-1)?.text.trim() === '@fin') {
    rows.shift();
    rows.pop();
  }
  const diag: Diagnostic[] = [];
  const a = parseCustom(rows, 1, diag);
  if (!a) throw Error('Ligne ' + diag[0]?.line + ' · ' + diag[0]?.message);
  return a;
}
