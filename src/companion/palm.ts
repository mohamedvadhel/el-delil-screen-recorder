// Certains écrans indiquent seulement 1 px, même pour une main entière.
// Ne filtrer que les contacts manifestement larges, en pixels CSS.
export function broadTouch(e: Pick<PointerEvent, 'pointerType' | 'width' | 'height'>) {
  return e.pointerType === 'touch' && Math.min(e.width, e.height) >= 40 && Math.max(e.width, e.height) >= 55;
}
