import type { ParamSpec } from './anim';
export const param = (
  id: string,
  label: string,
  unit: string,
  min: number,
  max: number,
  step: number,
  def: number
): ParamSpec => ({ id, label, unit, min, max, step, def });
