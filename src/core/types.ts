/** Structure d'un cours après analyse. Aucune dépendance au DOM : réutilisable partout (UI, worker, tests). */

export type Severity = 'error' | 'warning';

export interface Diagnostic {
  /** Ligne (à partir de 1) dans le fichier source. */
  line: number;
  severity: Severity;
  message: string;
}

export interface Meta {
  id?: string;
  titre?: string;
  chapitre?: string;
  niveau?: string;
  [key: string]: string | undefined;
}

/* ---------- texte en ligne ---------- */

export interface Marks {
  bold?: true;
  italic?: true;
  mark?: true;
}

export type Inline =
  ({ t: 'text'; v: string } & Marks) | ({ t: 'math'; tex: string } & Marks) | { t: 'code'; v: string } | { t: 'pause' };

/* ---------- blocs ---------- */

export interface MathRow {
  /** Membre gauche (avant « & ») ; absent si la ligne n'est pas alignée. */
  left?: string;
  right: string;
}

export type SignSlot = '' | '+' | '-' | '0' | '||' | string;
export type VarPos = 'h' | 'm' | 'b';

export interface VarValue {
  pos: VarPos;
  tex: string;
}

export interface VarPoint {
  /** Valeur (ou limite à gauche en cas de valeur interdite). */
  left: VarValue;
  /** Limite à droite, présente seulement pour une valeur interdite « || ». */
  right?: VarValue;
}

export type TableRow =
  | { t: 'signe'; label: string; slots: SignSlot[] }
  | { t: 'variation'; label: string; points: VarPoint[] }
  | { t: 'pause' };

export type CurveItem =
  | { t: 'fonction'; expr: string; label?: string; color: 1 | 2 | 3; dashed: boolean }
  | { t: 'point'; x: number; y: number; label?: string }
  | { t: 'escalier'; u0: number; n: number; name: string; f: number }
  /** Tangente à la fonction n° f (indice dans items) au point d'abscisse a. */
  | { t: 'tangente'; f: number; a: number; label?: string; color: 1 | 2 | 3 }
  /** Droite verticale x = c (asymptote, abscisse remarquable). */
  | { t: 'verticale'; x: number; label?: string; color: 1 | 2 | 3 }
  /** Lecture graphique : point de la courbe f d'abscisse x, projeté sur les deux axes. */
  | { t: 'lecture'; f: number; x: number; lx?: string; ly?: string }
  /** Points de mesure (croix), révélés un à un. */
  | { t: 'mesures'; pts: [number, number][]; label?: string; color: 1 | 2 | 3 }
  | { t: 'pause' };

/** Blocs de sciences à analyse et rendu différés. */
export type SciKind =
  | 'figure'
  | 'circuit'
  | 'mecanique'
  | 'animation'
  | 'chimie'
  | 'genetique'
  | 'onde'
  | 'schema'
  | 'scene3d'
  | 'diagramme'
  | 'champ';

/** Figure de géométrie calculée (bloc @figure, analysé à la demande par src/core/figure.ts). */
export interface FigureData {
  t: 'figure';
  line: number;
  x: [number, number];
  y: [number, number];
  grid: boolean;
  axes: boolean;
  items: FigItem[];
}

export type FigPt = [number, number];
export type FigColor = 1 | 2 | 3;

/** Élément calculé d'une figure de géométrie, dans l'ordre où il est tracé. */
export type FigItem =
  /** `dir` : direction (unitaire) où placer l'étiquette, à l'opposé du centre de la figure. */
  | { t: 'point'; x: number; y: number; label: string; color: FigColor; dir: FigPt }
  | { t: 'path'; pts: FigPt[]; closed: boolean; color: FigColor; dashed: boolean; label?: string }
  /** `start` : angle (radians) d'où part le tracé, comme la pointe du compas. */
  | { t: 'circle'; cx: number; cy: number; r: number; start: number; color: FigColor; dashed: boolean; label?: string }
  /** Angle au sommet (x, y) entre les directions unitaires u et v. */
  | {
      t: 'angle';
      x: number;
      y: number;
      u: FigPt;
      v: FigPt;
      right: boolean;
      arcs: number;
      color: FigColor;
      label?: string;
    }
  /** Codage de longueurs égales : n traits au milieu de chaque segment. */
  | { t: 'marks'; segs: [FigPt, FigPt][]; n: number; color: FigColor }
  | { t: 'text'; x: number; y: number; label: string; color: FigColor; dir: FigPt }
  | { t: 'pause' };

export type Block =
  | { t: 'p'; line: number; lines: Inline[][] }
  | { t: 'list'; line: number; ordered: boolean; items: Inline[][] }
  | { t: 'math'; line: number; aligned: boolean; rows: MathRow[] }
  | { t: 'pause'; line: number }
  | { t: 'tableau'; line: number; xLabel: string; xs: string[]; rows: TableRow[] }
  | {
      t: 'courbe';
      line: number;
      x: [number, number];
      y: [number, number];
      grid: boolean;
      ortho: boolean;
      /** Abscisses en échelle logarithmique (diagramme de Bode, décroissance sur plusieurs décades). */
      logx: boolean;
      /** Noms des axes (LaTeX), par exemple « t\\,(\\text{ms}) » et « u_C\\,(\\text{V}) ». */
      names: [string, string] | null;
      items: CurveItem[];
    }
  /**
   * Bloc de sciences (circuit…) : seul le corps est gardé ici, l'analyse et le rendu se chargent à la demande
   * (src/core/sci.ts pour les diagnostics, src/render/lazy.ts pour l'affichage).
   */
  | { t: 'sci'; line: number; kind: SciKind; body: { text: string; line: number }[] }
  | { t: 'blank'; line: number; height: number }
  | { t: 'error'; line: number; message: string };

/* ---------- cours ---------- */

export type StepKind = 'question' | 'etape' | 'conclusion' | 'note' | 'rappel' | 'page';

export interface Step {
  /** Identifiant stable (sert d'ancre aux annotations) : dépend du type et du numéro/titre. */
  id: string;
  kind: StepKind;
  /** Mot-clé tel qu'écrit dans le fichier (ex. « theoreme »). */
  raw: string;
  label: string;
  title: string;
  /** Texte court affiché en grand dans la marge (« Q1 », « 1.2 », « Théorème »…). */
  big: string;
  notes: string[];
  blocks: Block[];
  line: number;
}

export interface Group {
  title: string;
  badge: string;
  steps: number[];
}

export interface Lesson {
  meta: Meta;
  enonce: { title: string; blocks: Block[]; line: number } | null;
  steps: Step[];
  groups: Group[];
  diagnostics: Diagnostic[];
}
