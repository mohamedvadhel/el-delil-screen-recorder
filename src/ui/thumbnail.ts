/**
 * Miniature YouTube 1280×720 dessinée dans un canvas, aux couleurs El Delil : niveau et chapitre,
 * titre en grand (jusqu'à trois lignes, taille ajustée), marque en bas. Aucune ressource distante.
 */

export interface ThumbInput {
  /** Texte principal (titre du cours, modifiable). */
  title: string;
  /** Petite ligne au-dessus du titre (« 2ème Bac · Suites numériques »). */
  eyebrow: string;
  /** Signature en bas (« El Delil »). */
  brand: string;
}

export const THUMB = { width: 1280, height: 720 } as const;

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const PAD = 84;

/** Découpe `text` en lignes de largeur ≤ `max` (mots entiers ; un mot trop long reste seul). */
export function wrap(measure: (s: string) => number, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Plus grande taille (pas de 4 px) pour laquelle le titre tient en `maxLines` lignes. */
export function fitTitle(
  measureAt: (size: number, s: string) => number,
  text: string,
  max: number,
  maxLines = 3
): { size: number; lines: string[] } {
  for (let size = 104; size >= 52; size -= 4) {
    const lines = wrap((s) => measureAt(size, s), text, max);
    if (lines.length <= maxLines) return { size, lines };
  }
  const lines = wrap((s) => measureAt(52, s), text, max);
  const kept = lines.slice(0, maxLines);
  if (lines.length > maxLines) kept[maxLines - 1] = `${kept[maxLines - 1] ?? ''}…`;
  return { size: 52, lines: kept };
}

export function drawThumbnail(canvas: HTMLCanvasElement, input: ThumbInput): void {
  const { width: W, height: H } = THUMB;
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return;

  // fond : vert profond, léger halo, quadrillage de tableau très discret
  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0f1d17');
  bg.addColorStop(1, '#173a2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(W * 0.2, -40, 0, W * 0.2, -40, 760);
  glow.addColorStop(0, 'rgba(60, 207, 145, 0.22)');
  glow.addColorStop(1, 'rgba(60, 207, 145, 0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  c.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) {
    c.beginPath();
    c.moveTo(x + 0.5, 0);
    c.lineTo(x + 0.5, H);
    c.stroke();
  }
  for (let y = 0; y <= H; y += 48) {
    c.beginPath();
    c.moveTo(0, y + 0.5);
    c.lineTo(W, y + 0.5);
    c.stroke();
  }

  // grand ∫ décoratif à droite
  c.save();
  c.fillStyle = 'rgba(255, 255, 255, 0.06)';
  c.font = `italic 640px Georgia, "Times New Roman", serif`;
  c.textBaseline = 'alphabetic';
  c.fillText('∫', W - 330, H - 40);
  c.restore();

  // barre d'accent
  c.fillStyle = '#3ccf91';
  c.fillRect(PAD, PAD, 96, 10);

  // niveau · chapitre
  c.fillStyle = '#9ee8c6';
  c.font = `700 34px ${SANS}`;
  c.textBaseline = 'top';
  const eyebrow = input.eyebrow.toUpperCase();
  c.fillText(eyebrow, PAD, PAD + 40, W - PAD * 2);

  // titre
  const maxW = W - PAD * 2 - 120;
  const fit = fitTitle(
    (size, s) => {
      c.font = `800 ${size}px ${SANS}`;
      return c.measureText(s).width;
    },
    input.title.trim() || 'Cours de mathématiques',
    maxW
  );
  c.font = `800 ${fit.size}px ${SANS}`;
  c.fillStyle = '#ffffff';
  c.shadowColor = 'rgba(0, 0, 0, 0.35)';
  c.shadowBlur = 18;
  const lineH = fit.size * 1.12;
  const top = PAD + 110 + Math.max(0, (3 - fit.lines.length) * lineH * 0.35);
  fit.lines.forEach((l, i) => c.fillText(l, PAD, top + i * lineH));
  c.shadowBlur = 0;

  // marque
  const y = H - PAD - 64;
  c.fillStyle = '#197a56';
  c.beginPath();
  c.roundRect(PAD, y, 64, 64, 16);
  c.fill();
  c.fillStyle = '#ffffff';
  c.font = `italic 46px Georgia, "Times New Roman", serif`;
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.fillText('∫', PAD + 32, y + 34);
  c.textAlign = 'left';
  c.font = `800 34px ${SANS}`;
  c.fillText(input.brand, PAD + 84, y + 20);
  c.fillStyle = 'rgba(255, 255, 255, 0.62)';
  c.font = `500 24px ${SANS}`;
  c.fillText('Correction pas à pas', PAD + 84, y + 50);
}

export function thumbnailBlob(input: ThumbInput): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  drawThumbnail(canvas, input);
  return new Promise((ok) => canvas.toBlob(ok, 'image/png'));
}
