// La caméra de la tablette reste locale : elle ne déplace pas le cours filmé.
export type Area = { x: number; y: number; width: number; height: number };
export type Camera = { scale: number; dx: number; dy: number };
export const fit: Camera = { scale: 1, dx: 0, dy: 0 };
const clamp = (x: number, max: number) => Math.max(-max, Math.min(max, x));

export function frame(area: Area, width: number, height: number, camera: Camera) {
  const k = Math.min(width / area.width, height / area.height) * camera.scale;
  const w = k * area.width;
  const h = k * area.height;
  const dx = clamp(camera.dx, Math.max(0, (w - width) / 2));
  const dy = clamp(camera.dy, Math.max(0, (h - height) / 2));
  return { k, dx, dy, left: (width - w) / 2 + dx - area.x * k, top: (height - h) / 2 + dy - area.y * k };
}

export type Point = { x: number; y: number };
export function span(a: Point, b: Point) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
}

// Coordonnées du milieu des doigts par rapport au centre de la tablette.
export function pinch(camera: Camera, from: ReturnType<typeof span>, to: ReturnType<typeof span>): Camera {
  const scale = Math.max(1, Math.min(5, (camera.scale * to.distance) / from.distance));
  if (scale === 1) return fit;
  const ratio = scale / camera.scale;
  return { scale, dx: to.x - (from.x - camera.dx) * ratio, dy: to.y - (from.y - camera.dy) * ratio };
}
