/** Chrono et chapitres d'un enregistrement. TypeScript pur, sans DOM. */

export interface Mark {
  /** Temps depuis le début de l'enregistrement (ms, pauses exclues). */
  t: number;
  title: string;
  /** Numéro de l'étape du cours (pour refaire une étape). */
  step?: number;
}

/** 75 000 ms → « 01:15 » ; au-delà d'une heure : « 1:02:03 ». */
export function formatTime(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const two = (n: number): string => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(sec)}` : `${two(m)}:${two(sec)}`;
}

/** Durée minimale d'un chapitre YouTube. */
export const MIN_CHAPTER_MS = 10_000;

/**
 * Chapitres au format YouTube (« 00:00 Titre » par ligne) : le premier commence à 00:00,
 * un chapitre de moins de 10 s est fusionné avec le suivant (règle de YouTube), deux titres
 * identiques à la suite n'en font qu'un.
 */
export function chaptersText(marks: readonly Mark[], total: number): string {
  const sorted = [...marks].filter((m) => m.t >= 0 && m.t <= total).sort((a, b) => a.t - b.t);
  const out: Mark[] = [];
  for (const m of sorted) {
    const prev = out[out.length - 1];
    if (prev && prev.title === m.title) continue;
    // le chapitre précédent est trop court : il prend le titre du nouveau
    if (prev && m.t - prev.t < MIN_CHAPTER_MS) {
      out[out.length - 1] = { t: prev.t, title: m.title };
      continue;
    }
    out.push({ ...m });
  }
  const first = out[0];
  if (first) first.t = 0;
  const last = out[out.length - 1];
  if (last && out.length > 1 && total - last.t < MIN_CHAPTER_MS) out.pop();
  return out.map((m) => `${formatTime(m.t)} ${m.title}`).join('\n');
}

/** Nom de fichier d'un enregistrement : « cours-2026-12-11-20h15.mp4 ». */
export function videoName(title: string, date: Date, ext: string): string {
  const base =
    title
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^\w-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 60) || 'cours';
  const two = (n: number): string => String(n).padStart(2, '0');
  const d = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}-${two(date.getHours())}h${two(date.getMinutes())}`;
  return `${base}-${d}.${ext}`;
}

/** Chrono qui exclut les pauses. */
export class Chrono {
  private startedAt = 0;
  private pausedAt = 0;
  private pausedTotal = 0;
  running = false;
  paused = false;

  constructor(private readonly now: () => number = () => performance.now()) {}

  start(): void {
    this.startedAt = this.now();
    this.pausedTotal = 0;
    this.running = true;
    this.paused = false;
  }
  pause(): void {
    if (!this.running || this.paused) return;
    this.paused = true;
    this.pausedAt = this.now();
  }
  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    this.pausedTotal += this.now() - this.pausedAt;
  }
  stop(): number {
    const t = this.elapsed;
    this.running = false;
    this.paused = false;
    return t;
  }
  get elapsed(): number {
    if (!this.running) return 0;
    const end = this.paused ? this.pausedAt : this.now();
    return end - this.startedAt - this.pausedTotal;
  }
}

/* ---------- montage : étapes et chapitres après une coupe ou une nouvelle prise ---------- */

/** Plage [from, to[ (ms) de l'étape `step` dans une vidéo de durée `total`, ou null. */
export function stepRange(marks: readonly Mark[], step: number, total: number): { from: number; to: number } | null {
  const sorted = [...marks].sort((a, b) => a.t - b.t);
  const i = sorted.findIndex((m) => m.step === step);
  const start = sorted[i];
  if (!start) return null;
  const next = sorted.slice(i + 1).find((m) => m.step !== undefined && m.step !== step);
  return { from: start.t, to: Math.min(total, next?.t ?? total) };
}

/** Étapes d'une vidéo, dans l'ordre, avec leur plage (une seule entrée par étape). */
export function stepsOf(
  marks: readonly Mark[],
  total: number
): { step: number; title: string; from: number; to: number }[] {
  const seen = new Set<number>();
  const out: { step: number; title: string; from: number; to: number }[] = [];
  for (const m of [...marks].sort((a, b) => a.t - b.t)) {
    if (m.step === undefined || seen.has(m.step)) continue;
    seen.add(m.step);
    const r = stepRange(marks, m.step, total);
    if (r && r.to - r.from >= 500) out.push({ step: m.step, title: m.title, ...r });
  }
  return out;
}

/** Repères après avoir gardé [start, end] (ms) : décalés, et le repère en cours au début ramené à 0. */
export function trimMarks(marks: readonly Mark[], start: number, end: number): Mark[] {
  const sorted = [...marks].sort((a, b) => a.t - b.t);
  const before = sorted.filter((m) => m.t <= start).pop();
  const inside = sorted.filter((m) => m.t > start && m.t < end);
  return [...(before ? [{ ...before, t: start }] : []), ...inside].map((m) => ({ ...m, t: m.t - start }));
}

/**
 * Repères après le remplacement de [from, to[ de l'original par [takeStart, takeEnd[ d'une nouvelle
 * prise (ms) : début de l'original, repères de la prise, puis la suite décalée.
 */
export function spliceMarks(
  original: readonly Mark[],
  take: readonly Mark[],
  from: number,
  to: number,
  takeStart: number,
  takeEnd: number
): Mark[] {
  const len = takeEnd - takeStart;
  const head = original.filter((m) => m.t < from);
  const mid = take
    .filter((m) => m.t >= takeStart - 50 && m.t < takeEnd)
    .map((m) => ({ ...m, t: Math.max(from, m.t - takeStart + from) }));
  const tail = original.filter((m) => m.t >= to).map((m) => ({ ...m, t: m.t - to + from + len }));
  return [...head, ...mid, ...tail].sort((a, b) => a.t - b.t);
}

/** Nom d'une vidéo montée : « cours-…-coupee-14h05m12.mp4 » (jamais celui de la vidéo d'origine). */
export function editedName(name: string, kind: 'coupee' | 'corrigee', date: Date): string {
  const base = name.replace(/\.(mp4|webm)$/i, '').replace(/-(coupee|corrigee)-\d{2}h\d{2}m\d{2}$/, '');
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${base}-${kind}-${two(date.getHours())}h${two(date.getMinutes())}m${two(date.getSeconds())}.mp4`;
}
