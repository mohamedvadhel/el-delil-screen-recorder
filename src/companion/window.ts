import { desktop } from '../platform';

// L'application seule produit les images. Le premier cliché, pris pendant la
// confirmation, sert uniquement à vérifier la capture et n'est jamais envoyé.
export async function studioStream() {
  const api = await desktop();
  if (!api) throw Error('Studio Windows requis');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw Error('Canvas indisponible');
  const image = new Image();
  const capture = api.companionFrame;
  async function read() {
    image.src = 'data:image/jpeg;base64,' + (await capture());
    await image.decode();
    if (!image.naturalWidth) throw Error('Image vide');
  }
  await read();
  canvas.width = Math.min(1440, image.naturalWidth);
  canvas.height = Math.round((image.naturalHeight * canvas.width) / image.naturalWidth);
  const stream = canvas.captureStream(18);
  const track = stream.getVideoTracks()[0];
  if (!track) throw Error('Flux vidéo indisponible');
  let failures = 0;
  async function next() {
    if (!track || track.readyState === 'ended') return;
    try {
      await read();
      const width = Math.min(1440, image.naturalWidth);
      const height = Math.round((image.naturalHeight * width) / image.naturalWidth);
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx?.drawImage(image, 0, 0, width, height);
      failures = 0;
    } catch {
      if (++failures >= 3) {
        track.stop();
        track.dispatchEvent(new Event('ended'));
        return;
      }
    }
    window.setTimeout(next, 55);
  }
  window.setTimeout(next, 100);
  return stream;
}
