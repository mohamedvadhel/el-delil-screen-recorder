// Seules les surfaces enregistrées par le lecteur acceptent un geste distant.
export interface Gesture {
  move(x: number, y: number): void;
  end?(): void;
}
type Start = (target: Element, x: number, y: number) => Gesture | undefined;
const surfaces = new WeakMap<Element, Start>();

export function beginGesture(target: Element, x: number, y: number) {
  const svg = target.closest('svg');
  return svg ? surfaces.get(svg)?.(target, x, y) : undefined;
}

export function registerGesture(svg: SVGSVGElement, start: Start) {
  surfaces.set(svg, start);
  let active: Gesture | undefined;
  svg.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || active || !(e.target instanceof Element)) return;
    active = start(e.target, e.clientX, e.clientY);
    if (active) svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', (e) => {
    if (svg.hasPointerCapture(e.pointerId)) active?.move(e.clientX, e.clientY);
  });
  svg.addEventListener('lostpointercapture', () => {
    active?.end?.();
    active = undefined;
  });
}
