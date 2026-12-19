import { angle, intersection, projectPoint, section, sub } from './spatial';
import { camera, type XYZ } from './space';
import { arities, construction, coords, validShape, type Shape } from './construction';
import type { Animation, AnimModel, Params, ParamSpec } from './anim';
import { formula, reserved } from './expr';
import type { Pt, SceneItem } from './scene';
import type { Diagnostic } from './types';
import { param } from './param';

type Row = { text: string; line: number };
type Rule = { id: string; value: (scope: Params) => number; line: number; positive: boolean; shape?: Shape };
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
const samples = (start: number, end: number, discrete: boolean) =>
  discrete
    ? Array.from({ length: end - start + 1 }, (_, i) => start + i)
    : Array.from({ length: 101 }, (_, i) => start + ((end - start) * i) / 100);
/** Notation affichée (KaTeX, sans `$`) d'une variable, d'une mesure ou d'un curseur. */
function notation(s: string) {
  if (!/^[\p{L}\p{N}\\{}_^()|'′,.+\-=/ ]{1,40}$/u.test(s)) throw Error('Notation invalide');
  return s;
}
export function parseCustom(body: readonly Row[], line: number, diag: Diagnostic[]): Animation | null {
  let at = line;
  try {
    const rows = body.filter((r) => r.text.trim() && !r.text.trim().startsWith('%'));
    if (rows.length > 40) throw Error('40 lignes maximum');
    const spatial = rows.some((r) => /^espace\s*:/i.test(r.text.trim()));
    const shapes: Shape[] = [];
    let size = 0,
      traceId = '';
    const names = new Set(['t']);
    const cameraName = (id: string) => spatial && camera.some((p) => p.id === id);
    const points = new Set<string>();
    const hidden = new Set<string>();
    const params: ParamSpec[] = [];
    const rules: Rule[] = [];
    const objects: ((s: Params) => SceneItem)[] = [];
    const handles: NonNullable<AnimModel['handles']> = [];
    const def: Params = {};
    let title = 'Simulation libre',
      duration = 0,
      checkpoint: ((p: Params) => number) | undefined,
      measure = '',
      units = '',
      label = '',
      moving = false,
      courbe = true;
    let axis: { symbol: string; label: string; start: number; discrete: boolean; unit: string } | undefined;
    let trace: ((s: Params) => Pt) | undefined;
    const seen = new Set<string>();
    const define = (id: string, value: Rule['value'], positive = false) => {
      if (!/^[a-z]{1,10}$/.test(id) || names.has(id) || cameraName(id) || reserved(id))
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
    function checkPoint(a: string) {
      if (!/^[A-Z]$/.test(a) || points.has(a) || points.size >= 10)
        throw Error('Chaque point doit avoir une lettre majuscule distincte (10 maximum)');
    }
    for (const r of rows) {
      at = r.line;
      if (r.text.length > 240 || /[\r\n]/.test(r.text)) throw Error('Ligne trop longue ou invalide');
      const match = /^([a-zéè]+)\s*:\s*(.+)$/i.exec(r.text.trim());
      if (!match) throw Error('Directive attendue');
      const key = (match[1] ?? '').toLowerCase().replace(/[éè]/g, 'e');
      const fields = (match[2] ?? '').split(';').map((x) => x.trim());
      const [a = '', b = '', c = '', d = '', e = '', f = ''] = fields;
      // une figure indépendante de t n'affiche pas le temps
      if (
        !['titre', 'variable', 'notation', 'param', 'repere', 'duree'].includes(key) &&
        /(^|[^a-z])t([^a-z]|$)/.test(match[2] ?? '')
      )
        moving = true;
      function count(min: number, max = min) {
        if (fields.length < min || fields.length > max || fields.some((x) => !x))
          throw Error('Champs incorrects pour ' + key);
      }
      if (['modele', 'titre', 'duree', 'variable', 'repere', 'mesure', 'courbe', 'trace', 'espace'].includes(key)) {
        if (seen.has(key)) throw Error('Directive répétée « ' + key + ' »');
        seen.add(key);
      }
      if (spatial && key === 'masquer') {
        fields.forEach(ref);
        fields.forEach((id) => hidden.add(id));
        continue;
      }
      if (spatial && ['projection', 'intersection', 'distance', 'angle', 'section'].includes(key)) {
        const ids = fields.slice(1);
        if (key === 'section') {
          count(6, 9);
          const matches = shapes.filter(
            (q) =>
              ['sphere', 'tetraedre', 'pave'].includes(q.kind) &&
              q.kind === e &&
              q.ids.join(';') === fields.slice(5).join(';')
          );
          if (matches.length > 1) throw Error('Plusieurs solides correspondent à cette section');
          const solid = matches[0];
          if (!solid) throw Error('Déclarer le solide avant la section avec les mêmes sommets');
          const plane = [b, c, d];
          plane.forEach(ref);
          shapes.push({ kind: key, ids: plane, cut: solid });
          define(
            a,
            (s) =>
              section(
                coords(b, s),
                coords(c, s),
                coords(d, s),
                solid.ids.map((id) => coords(id, s)),
                solid.radius ? s[solid.radius] : undefined,
                false
              ).area
          );
          continue;
        }
        ids.forEach(ref);
        if (key === 'angle') {
          count(4);
          shapes.push({ kind: key, ids });
          define(a, (s) => angle(coords(b, s), coords(c, s), coords(d, s)));
          continue;
        }
        const foot = (s: Params) =>
          projectPoint(coords(b, s), coords(c, s), coords(d, s), e ? coords(e, s) : undefined);
        if (key === 'distance') {
          count(3, 5);
          define(a, (s) => Math.hypot(...sub(coords(b, s), d ? foot(s) : coords(c, s))));
          continue;
        }
        if (key === 'projection') count(4, 5);
        else count(5, 6);
        checkPoint(a);
        const value =
          key === 'projection'
            ? foot
            : (s: Params) =>
                intersection(coords(b, s), coords(c, s), coords(d, s), coords(e, s), f ? coords(f, s) : undefined);
        for (const axis of [0, 1, 2] as const) define('xyz'.charAt(axis) + a.toLowerCase(), (s) => value(s)[axis]);
        points.add(a);
        continue;
      }
      const arity = arities.get(key);
      if (spatial && arity) {
        count(key === 'sphere' ? 2 : arity);
        const ids = fields.slice(0, arity);
        ids.forEach(ref);
        const shape: Shape = { kind: key, ids };
        if (key === 'sphere') {
          shape.radius = 'rayon' + shapes.length;
          rules.push({ id: shape.radius, value: compile(b), line: at, positive: true });
        }
        shapes.push(shape);
        rules.push({
          id: key + shapes.length,
          value: (s) => (validShape(shape, s) ? 1 : NaN),
          shape,
          line: at,
          positive: false
        });
        continue;
      }
      if (spatial && (key === 'liaison' || key === 'cercle')) throw Error(key + ' est réservé à la 2D');
      switch (key) {
        case 'espace': {
          if (fields.length !== 1) count(4);
          size = numeric(a);
          if (size < 0.001) throw Error('Rayon du cadre 3D trop petit');
          for (const [i, spec] of camera.entries()) {
            const field = fields[i + 1];
            const value = field === undefined ? spec.def : numeric(field);
            if (value < spec.min || value > spec.max || !Number.isInteger((value - spec.min) / spec.step))
              throw Error('Caméra invalide pour ' + spec.id);
            def[spec.id] = value;
          }
          break;
        }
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
          if (seen.has('variable')) throw Error('duree ou variable, pas les deux');
          duration = numeric(a);
          if (duration < 0.1 || duration > 120) throw Error('Durée de 0,1 à 120 secondes attendue');
          break;
        case 'variable': {
          // variable: symbole ; début ; fin ; libellé ; discret ou unité — t prend les valeurs de début à fin
          count(4, 5);
          if (seen.has('duree')) throw Error('duree ou variable, pas les deux');
          const start = numeric(b),
            end = numeric(c),
            discrete = e.toLowerCase() === 'discret',
            symbolUnit = discrete ? '' : unit(e);
          if (!(end > start) || (discrete && (!Number.isInteger(start) || !Number.isInteger(end) || end - start > 100)))
            throw Error('Intervalle de la variable invalide');
          if (!/^[\p{L}][\p{L}\p{N} ’'(),.−+–-]{0,39}$/u.test(d)) throw Error('Libellé invalide');
          axis = { symbol: notation(a), label: d, start, discrete, unit: symbolUnit };
          duration = end;
          break;
        }
        case 'notation':
          // notation: texte (la mesure) ou notation: nom ; texte (un paramètre déjà déclaré)
          count(1, 2);
          if (fields.length === 1) {
            if (label) throw Error('Notation répétée');
            label = notation(a);
          } else {
            const spec = params.find((q) => q.id === a);
            if (!spec) throw Error('Paramètre inconnu « ' + a + ' »');
            spec.label = notation(b);
          }
          break;
        case 'repere': {
          count(1);
          const fixed = Number(a.replace(',', '.'));
          if (Number.isFinite(fixed)) {
            const seconds = numeric(a);
            checkpoint = () => seconds;
          } else {
            checkpoint = formula(a, new Set(params.map((p) => p.id)));
          }
          break;
        }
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
          if (!/^[a-z]{1,10}$/.test(a) || names.has(a) || cameraName(a) || reserved(a))
            throw Error('Paramètre invalide ou déjà défini');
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
          count(spatial || polar ? 4 : 3);
          checkPoint(a);
          const suffix = a.toLowerCase();
          if (spatial) {
            const values = [b, c, d].map(compile);
            values.forEach((v, i) => define('xyz'.charAt(i) + suffix, v));
            points.add(a);
            break;
          }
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
        case 'ligne':
        case 'legende': {
          const label = key === 'legende';
          if (spatial || (label ? !/^[A-Za-z]{1,6}$/.test(a) : fields.length % 2)) throw Error('Tracé 2D invalide');
          if (label) count(3);
          else count(4, 40);
          const ids = fields.slice(label ? 1 : 0).map((expr) => {
            const id = '#' + rules.length;
            rules.push({ id, value: compile(expr), line: at, positive: false });
            return id;
          });
          const atPoint = (s: Params, i: number): Pt => [s[ids[i] ?? ''] ?? NaN, s[ids[i + 1] ?? ''] ?? NaN];
          objects.push((s) =>
            label
              ? { t: 'label', p: atPoint(s, 0), text: a, color: 1 }
              : {
                  t: 'path',
                  pts: Array.from({ length: ids.length / 2 }, (_, i) => atPoint(s, 2 * i)),
                  color: 1,
                  style: 'line'
                }
          );
          break;
        }
        case 'trace':
          count(1);
          traceId = a;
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
    if (!seen.has('modele') || (!axis && !duration) || !measure || !points.size)
      throw Error('Il faut modele: libre, duree ou variable, au moins un point et une mesure');
    const start = axis?.start ?? 0;
    // part du parcours atteinte à l'instant t (tracés progressifs)
    const reached = (t: number) => Math.ceil(((t - start) * 100) / (duration - start));
    function run(t: number, p: Params) {
      const scope: Params = { ...def, ...p, t };
      for (const rule of rules) {
        let v: number;
        try {
          v = rule.value(scope);
        } catch (err) {
          at = rule.line;
          throw Error(
            (err instanceof Error ? err.message : 'Construction impossible') + ' à t = ' + Number(t.toFixed(4)),
            { cause: err }
          );
        }
        if (!Number.isFinite(v) || Math.abs(v) > limit || (rule.positive && v < 0)) {
          at = rule.line;
          if (rule.shape)
            throw Error(
              'Construction dégénérée (' +
                rule.shape.kind +
                ' ' +
                rule.shape.ids.join('') +
                ') à t = ' +
                Number(t.toFixed(4))
            );
          throw Error('Valeur non définie ou hors limites pour ' + rule.id + ' à t = ' + Number(t.toFixed(4)));
        }
        scope[rule.id] = v;
      }
      return scope;
    }
    const visible = new Set([...points].filter((id) => !hidden.has(id)));
    const physical = params.slice();
    if (spatial) params.push(...camera);
    const grid = samples(start, duration, axis?.discrete ?? false);
    const stopAt = checkpoint;
    const times = (p: Params) => {
      if (!stopAt) return grid;
      const stop = stopAt(p);
      if (!Number.isFinite(stop) || stop < start || stop > duration) throw Error('Repère hors de la durée');
      return [...grid, stop];
    };
    const validate = (p: Params) => {
      for (const spec of params) {
        const n = ((p[spec.id] ?? spec.def) - spec.min) / spec.step;
        if (Math.abs(n - Math.round(n)) > 1e-5) throw Error('Pas incorrect pour ' + spec.id);
      }
      for (const t of times(p)) run(t, p);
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
    let trail3: XYZ[] = [];
    function spaceScene(t: number, p: Params, scope: Params) {
      const track: XYZ[] = [];
      if (traceId && t > start) {
        if (!last || physical.some((q) => last?.[q.id] !== p[q.id])) {
          trail3 = grid.map((time) => coords(traceId, run(time, p)));
          last = { ...p };
        }
        track.push(...trail3.slice(0, reached(t)), coords(traceId, scope));
      }
      return construction(scope, size, visible, shapes, track);
    }
    function trajectory(t: number, p: Params, current: Params): SceneItem[] {
      const position = trace;
      if (!position || t === start) return [];
      if (!last || params.some((q) => last?.[q.id] !== p[q.id])) {
        trail = grid.map((time) => position(run(time, p)));
        last = { ...p };
      }
      const pts = trail.slice(0, axis?.discrete ? grid.indexOf(Math.round(t)) : reached(t));
      pts.push(position(current));
      return [{ t: 'path', style: 'line', color: 3, pts }];
    }
    const model: AnimModel = {
      id: 'libre',
      title,
      params,
      ...(spatial ? { space: true } : { handles }),
      tmax: () => duration,
      ...(axis
        ? {
            axis: {
              symbol: axis.symbol,
              unit: axis.unit,
              label: axis.label,
              ...(start ? { min: start } : {}),
              ...(axis.discrete ? { discrete: true } : {})
            }
          }
        : moving
          ? {}
          : { still: true }),
      definition: rows.map((r) => r.text.trim()),
      validate,
      ...(stopAt === undefined ? {} : { checkpoint: (p: Params) => ({ t: stopAt(p), label: 'Repère' }) }),
      curve: {
        label: label || measure,
        unit: units,
        y,
        marks: () => [],
        range: (p) => {
          const values = times(p).map((t) => y(t, p));
          const lo = Math.min(0, ...values),
            hi = Math.max(0, ...values),
            margin = Math.max(0.01, (hi - lo) * 0.1);
          return [lo - margin, hi + margin];
        }
      },
      scene(t, p) {
        try {
          const scope = run(t, p);
          if (spatial) return spaceScene(t, p, scope);
          return [...trajectory(t, p, scope), ...objects.map((draw) => draw(scope))];
        } catch {
          return [{ t: 'label', p: [0, 0], text: '\\text{Valeur indéfinie}', color: 3 }];
        }
      },
      readout: (t, p) => [
        ...(axis
          ? [[axis.symbol, t, axis.unit] as [string, number, string]]
          : moving
            ? [['t', t, 's'] as [string, number, string]]
            : []),
        [label || measure, y(t, p), units]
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
        if (model.space && /^espace\s*:/i.test(row))
          return (
            'espace: ' +
            row.split(';')[0]?.split(':')[1]?.trim() +
            ' ; ' +
            camera.map((q) => params[q.id] ?? q.def).join(' ; ')
          );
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
