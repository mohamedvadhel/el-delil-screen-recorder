import type { PresenterState, ToBoard } from '../presenter/channel';
import type { Tool, InkColor, WidthId } from '../ink/model';

export interface Mirror {
  workshop?: boolean;
  state: PresenterState;
  tool: Tool;
  color: InkColor;
  width: WidthId;
  palette: string[];
  bounds: string;
  handles: [number, number, number][];
  view: string;
}
export interface PenPoint {
  type: 'ink' | 'drag';
  phase: 'down' | 'move' | 'up' | 'cancel';
  x: number;
  y: number;
  pressure: number;
  view: string;
}
export type Input = PenPoint | ToBoard | { type: 'tool'; key: string };
const commands = ['primary', 'back', 'pause', 'finish', 'center', 'rec-pause', 'rec-stop'];
const anim = [
  'toggle',
  'step',
  'back',
  'slow',
  'reset',
  'components',
  'energy',
  'auto',
  'forces',
  'compare',
  'checkpoint'
];
export const tools = [
  ['d', 'Stylo'],
  ['h', 'Surligneur'],
  ['e', 'Gomme'],
  ['l', 'Laser'],
  ['v', 'Pointeur']
] as const;
const unit = (n: unknown) => typeof n === 'number' && n >= 0 && n <= 1;
export function validInput(value: unknown): value is Input {
  if (!value || typeof value !== 'object') return false;
  const m = value as Input;
  switch (m.type) {
    case 'drag':
    case 'ink':
      return (
        ['down', 'move', 'up', 'cancel'].includes(m.phase) &&
        unit(m.x) &&
        unit(m.y) &&
        unit(m.pressure) &&
        typeof m.view === 'string'
      );
    case 'tool':
      return [...tools.map((t) => t[0]), '1', '2', '3', 'g', 'undo', 'redo'].includes(m.key);
    case 'cmd':
      return commands.includes(m.cmd);
    case 'anim':
      return (
        !!m.cmd &&
        (anim.includes(m.cmd.action) ||
          (Number.isFinite(m.cmd.value) &&
            (m.cmd.action === 'seek' || (m.cmd.action === 'param' && typeof m.cmd.id === 'string'))))
      );
    case 'recall':
      return m.anchor === null || typeof m.anchor === 'string';
    case 'recall-place':
      return ['gauche', 'centre', 'droite'].includes(m.where);
    default:
      return false;
  }
}
