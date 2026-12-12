/**
 * Montage léger des vidéos enregistrées, sur l'appareil (Mediabunny, WebCodecs) :
 * - couper le début et la fin : copie des images sans réencodage quand c'est possible (rapide),
 *   précise à l'image près ;
 * - remplacer une étape par une nouvelle prise : la vidéo est recollée (début, nouvelle prise, suite)
 *   et réencodée une fois, aux réglages de l'enregistrement.
 *
 * Chargé à la demande, comme l'enregistrement.
 */
import {
  MP4,
  WEBM,
  AudioSampleSink,
  AudioSampleSource,
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  Mp4OutputFormat,
  Output,
  StreamTarget,
  VideoSampleSink,
  VideoSampleSource,
  canEncodeAudio
} from 'mediabunny';
import { pickAudio } from './audio';
import { KEYFRAME_SECONDS, QUALITIES, QUALITY_ORDER } from './quality';
import type { VideoFile } from './videos';

/** Avancement de 0 à 1. */
export type Progress = (p: number) => void;

function output(file: VideoFile): { out: Output; target: StreamTarget | BufferTarget } {
  const target = file.writable ? new StreamTarget(file.writable, { chunked: true }) : new BufferTarget();
  const out = new Output({ format: new Mp4OutputFormat({ fastStart: file.writable ? false : 'in-memory' }), target });
  return { out, target };
}

function finish(file: VideoFile, target: StreamTarget | BufferTarget): void {
  if (target instanceof BufferTarget && target.buffer) file.blob = new Blob([target.buffer], { type: 'video/mp4' });
}

const open = (blob: Blob): Input => new Input({ source: new BlobSource(blob), formats: [MP4, WEBM] });

/** Durée d'une vidéo (s). */
export async function duration(blob: Blob): Promise<number> {
  const input = open(blob);
  try {
    return await input.computeDuration();
  } finally {
    input.dispose();
  }
}

/** Garde [start, end] (s) de la vidéo. */
export async function trimVideo(
  src: Blob,
  start: number,
  end: number,
  file: VideoFile,
  progress?: Progress
): Promise<void> {
  const input = open(src);
  const { out, target } = output(file);
  try {
    const conversion = await Conversion.init({ input, output: out, trim: { start, end }, showWarnings: false });
    if (!conversion.isValid) throw new Error('format de vidéo non pris en charge');
    if (progress) conversion.onProgress = progress;
    await conversion.execute();
    finish(file, target);
  } finally {
    input.dispose();
  }
}

/** Débit d'encodage adapté à la hauteur de l'image (réglages de quality.ts). */
function bitrateFor(height: number): { video: number; audio: number } {
  const q = QUALITY_ORDER.find((k) => QUALITIES[k].height >= height - 8) ?? '1080p';
  return { video: QUALITIES[q].bitrate, audio: QUALITIES[q].audio };
}

/**
 * Remplace [from, to] (s) de `original` par [take.start, take.end] de la nouvelle prise : début de
 * l'original, nouvelle prise, puis la suite. Les images de la prise sont ramenées au format de l'original.
 */
export async function spliceVideo(
  original: Blob,
  take: { blob: Blob; start: number; end: number },
  from: number,
  to: number,
  file: VideoFile,
  progress?: Progress
): Promise<void> {
  const a = open(original);
  const b = open(take.blob);
  try {
    const [va, vb] = [await a.getPrimaryVideoTrack(), await b.getPrimaryVideoTrack()];
    if (!va || !vb) throw new Error('vidéo sans image');
    const [aa, ab] = [await a.getPrimaryAudioTrack(), await b.getPrimaryAudioTrack()];
    const [endA, endB] = [await a.computeDuration(), await b.computeDuration()];
    const rate = bitrateFor(va.displayHeight);

    const { out, target } = output(file);
    const video = new VideoSampleSource({
      codec: 'avc',
      bitrate: rate.video,
      bitrateMode: 'variable',
      latencyMode: 'quality',
      contentHint: 'text',
      keyFrameInterval: KEYFRAME_SECONDS,
      sizeChangeBehavior: 'contain'
    });
    out.addVideoTrack(video, { frameRate: 30 });
    // le son seulement si l'original en a un (sinon la prise reste muette elle aussi)
    const choice = aa ? await pickAudio(canEncodeAudio, rate.audio, aa.numberOfChannels, aa.sampleRate) : null;
    const audio = choice ? new AudioSampleSource({ codec: choice.codec, bitrate: choice.bitrate }) : null;
    if (audio) out.addAudioTrack(audio);
    await out.start();

    const tStart = Math.max(0, take.start);
    const tEnd = Math.min(endB, take.end);
    const len = Math.max(0, tEnd - tStart);
    const total = from + len + Math.max(0, endA - to);
    const pieces = [
      { track: va, audio: aa, start: 0, end: from, shift: 0 },
      { track: vb, audio: ab, start: tStart, end: tEnd, shift: from - tStart },
      { track: va, audio: aa, start: to, end: endA, shift: from + len - to }
    ].filter((p) => p.end > p.start + 0.01);

    // images ramenées à 30 par seconde : un écart d'au moins une image entre deux images gardées
    const FRAME = 1 / 30;
    let last = -FRAME;
    let lastAudio = 0;
    for (const p of pieces) {
      for await (const s of new VideoSampleSink(p.track).samples(p.start, p.end)) {
        // l'image qui couvre le début du morceau commence au raccord, pas avant
        const t = Math.max(s.timestamp, p.start) + p.shift;
        // pas de doublon ni de retour en arrière aux raccords
        if (t >= last + FRAME - 0.001) {
          s.setTimestamp(t);
          await video.add(s);
          last = t;
          progress?.(Math.min(0.99, t / total));
        }
        s.close();
      }
      if (audio && p.audio) {
        for await (const s of new AudioSampleSink(p.audio).samples(p.start, p.end)) {
          const t = s.timestamp + p.shift;
          if (t >= lastAudio - 0.001) {
            s.setTimestamp(t);
            await audio.add(s);
            lastAudio = t + s.duration;
          }
          s.close();
        }
      }
    }
    video.close();
    audio?.close();
    await out.finalize();
    finish(file, target);
    progress?.(1);
  } finally {
    a.dispose();
    b.dispose();
  }
}
