/**
 * Choix de l'encodeur audio d'après ce que l'appareil sait vraiment faire, réglages compris.
 * Windows (Media Foundation) n'encode l'AAC qu'à 96, 128, 160 ou 192 kbit/s : demander 64 kbit/s
 * échoue au premier son, et la vidéo entière était perdue. On essaie donc, dans l'ordre :
 * AAC au débit voulu, AAC à 96 puis 128 kbit/s, Opus au débit voulu, Opus à 96 kbit/s.
 * TypeScript pur : la fonction de test est fournie par l'appelant (Mediabunny).
 */

export type AudioCodec = 'aac' | 'opus';

export interface AudioChoice {
  codec: AudioCodec;
  bitrate: number;
}

export type CanEncodeAudio = (
  codec: AudioCodec,
  options: { numberOfChannels: number; sampleRate: number; bitrate: number }
) => Promise<boolean>;

export async function pickAudio(
  can: CanEncodeAudio,
  want: number,
  numberOfChannels = 1,
  sampleRate = 48_000
): Promise<AudioChoice | null> {
  const tries: AudioChoice[] = [
    { codec: 'aac', bitrate: want },
    { codec: 'aac', bitrate: 96_000 },
    { codec: 'aac', bitrate: 128_000 },
    { codec: 'opus', bitrate: want },
    { codec: 'opus', bitrate: 96_000 }
  ];
  const seen = new Set<string>();
  for (const t of tries) {
    const k = `${t.codec}:${t.bitrate}`;
    if (seen.has(k)) continue;
    seen.add(k);
    try {
      if (await can(t.codec, { numberOfChannels, sampleRate, bitrate: t.bitrate })) return t;
    } catch {
      /* configuration refusée : on essaie la suivante */
    }
  }
  return null;
}
