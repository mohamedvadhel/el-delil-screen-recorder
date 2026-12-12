/**
 * Import d'une image depuis les fichiers de l'appareil : orientation corrigée, réduite à 2000 px
 * au plus et recompressée (WebP, ou JPEG si le navigateur ne sait pas l'écrire ; PNG si elle a de
 * la transparence), pour rester légère dans les annotations du cours.
 */
import { PICTURE_LIMITS } from '../ink/model';

const MAX_SIDE = 2000;

export interface LoadedPicture {
  src: string;
  ratio: number;
}

function toDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('lecture impossible'));
    r.readAsDataURL(blob);
  });
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Transparence dans l'image ? (échantillon d'un pixel sur 16 dans chaque sens) */
function hasAlpha(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  const d = ctx.getImageData(0, 0, w, h).data;
  for (let y = 0; y < h; y += 16)
    for (let x = 0; x < w; x += 16) if ((d[(y * w + x) * 4 + 3] ?? 255) < 250) return true;
  return false;
}

export async function loadPicture(file: File): Promise<LoadedPicture> {
  if (!file.type.startsWith('image/')) throw new Error('ce fichier n’est pas une image');
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('format d’image non pris en charge (essaie une photo JPEG ou PNG)');
  }
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k));
  const h = Math.max(1, Math.round(bmp.height * k));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas indisponible');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const alpha =
    file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/gif' ? hasAlpha(ctx, w, h) : false;
  let blob: Blob | null = null;
  for (const [type, q] of alpha
    ? ([
        ['image/webp', 0.9],
        ['image/png', 1]
      ] as const)
    : ([
        ['image/webp', 0.86],
        ['image/jpeg', 0.88]
      ] as const)) {
    blob = await encode(canvas, type, q);
    // Safari peut renvoyer du PNG quand il ne sait pas écrire le format demandé
    if (blob && blob.type === type) break;
  }
  if (!blob) throw new Error('compression impossible');
  const src = await toDataURL(blob);
  if (src.length > PICTURE_LIMITS.src) throw new Error('image trop lourde, même réduite');
  return { src, ratio: h / w };
}
