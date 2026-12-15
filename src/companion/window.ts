// Vérification locale avant le premier envoi. Une fenêtre choisie par erreur ne doit
// jamais parvenir au téléphone. F11 évite le décalage dû au cadre de la fenêtre.
export async function checkWindow(stream: MediaStream) {
  const dialog = document.querySelector('dialog[open] .yes')?.closest('dialog');
  if (!dialog) return false;
  const marker = document.createElement('canvas');
  marker.width = 8;
  marker.height = 1;
  marker.style.cssText = 'position:fixed;left:30vw;top:45vh;width:40vw;height:10vh;image-rendering:pixelated';
  const colors = crypto.getRandomValues(new Uint8Array(8));
  const brush = marker.getContext('2d');
  if (!brush) return false;
  colors.forEach((n, i) => {
    brush.fillStyle = ['#fc1245', '#10ef5a', '#1656ff', '#ffed23'][n % 4] ?? 'black';
    brush.fillRect(i, 0, 1, 1);
  });
  const expected = brush.getImageData(0, 0, 8, 1).data;
  const video = document.createElement('video');
  video.muted = true;
  video.srcObject = stream;
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  dialog.append(marker);
  try {
    void video.play().catch(() => {});
    for (let i = 0; i < 24 && marker.isConnected; i++) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      const w = video.videoWidth,
        h = video.videoHeight;
      if (video.readyState < 2 || !w || Math.abs((w * innerHeight) / (h * innerWidth) - 1) > 0.015) continue;
      ctx.drawImage(video, w * 0.3, h * 0.49, w * 0.4, h * 0.02, 0, 0, 80, 1);
      const data = ctx.getImageData(0, 0, 80, 1).data;
      if (expected.every((n, j) => Math.abs(n - (data[(Math.floor(j / 4) * 10 + 5) * 4 + (j % 4)] ?? -255)) < 55))
        return true;
    }
    return false;
  } finally {
    marker.remove();
    video.srcObject = null;
  }
}
