import { customAnimation, customSource } from './custom';
import { MODELS, type Animation } from './anim';

const format = 'el-delil.simulation';
/** Le fichier décrit une expérience à rejouer depuis le début de l’axe, sans les notes du professeur. */
export function encodeSimulation({ model, params, courbe }: Animation): string {
  if (model.definition)
    return JSON.stringify(
      { format, version: 2, model: 'libre', source: customSource({ model, params, courbe }) },
      null,
      2
    );
  return JSON.stringify(
    {
      format,
      version: 1,
      model: model.id,
      params: Object.fromEntries(model.params.map((s) => [s.id, params[s.id] ?? s.def])),
      courbe
    },
    null,
    2
  );
}

function record(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/** Lecture pure, réutilisable par un lecteur indépendant du studio. */
export function decodeSimulation(source: string): Animation {
  const x: unknown = JSON.parse(source);
  if (record(x) && x.format === format && x.version === 2 && x.model === 'libre' && typeof x.source === 'string')
    return customAnimation(x.source);
  if (
    !record(x) ||
    x.format !== format ||
    x.version !== 1 ||
    typeof x.model !== 'string' ||
    !Object.hasOwn(MODELS, x.model) ||
    typeof x.courbe !== 'boolean' ||
    !record(x.params)
  )
    throw new Error('Format ou modèle de simulation non reconnu.');
  const model = MODELS[x.model];
  if (!model || Object.keys(x.params).length !== model.params.length)
    throw new Error('Paramètres de simulation incompatibles.');
  const params: Record<string, number> = {};
  for (const s of model.params) {
    const v = x.params[s.id];
    if (typeof v !== 'number' || !Number.isFinite(v) || (s.integer && !Number.isInteger(v)) || v < s.min || v > s.max)
      throw new Error('Paramètre invalide : ' + s.id);
    params[s.id] = v;
  }
  return { model, params, courbe: x.courbe };
}
