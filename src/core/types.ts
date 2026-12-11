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
      items: CurveItem[];
    }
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
