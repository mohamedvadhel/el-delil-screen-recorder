import { describe, expect, it } from 'vitest';
import { pickAudio, type CanEncodeAudio } from '../../src/record/audio';

describe('choix de l’encodeur audio', () => {
  it('Windows : l’AAC à 64 kbit/s est refusé, on passe à 96 kbit/s', async () => {
    const windows: CanEncodeAudio = (codec, o) =>
      Promise.resolve(codec === 'aac' ? [96_000, 128_000, 160_000, 192_000].includes(o.bitrate) : true);
    expect(await pickAudio(windows, 64_000, 1, 48_000)).toEqual({ codec: 'aac', bitrate: 96_000 });
  });

  it('garde le débit voulu quand il est accepté', async () => {
    expect(await pickAudio(() => Promise.resolve(true), 64_000)).toEqual({ codec: 'aac', bitrate: 64_000 });
  });

  it('se rabat sur Opus sans AAC, et transmet les vrais réglages du micro', async () => {
    const seen: string[] = [];
    const noAac: CanEncodeAudio = (codec, o) => {
      seen.push(`${codec}:${o.bitrate}:${o.numberOfChannels}:${o.sampleRate}`);
      return codec === 'aac' ? Promise.reject(new Error('non')) : Promise.resolve(true);
    };
    expect(await pickAudio(noAac, 64_000, 2, 44_100)).toEqual({ codec: 'opus', bitrate: 64_000 });
    expect(seen).toContain('aac:64000:2:44100');
  });

  it('aucun encodeur : vidéo muette plutôt que perdue', async () => {
    expect(await pickAudio(() => Promise.resolve(false), 96_000)).toBeNull();
  });
});
