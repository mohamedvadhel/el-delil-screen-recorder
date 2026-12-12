/**
 * Enregistrement de l'onglet : capture (getDisplayMedia), encodage H.264 matériel par WebCodecs
 * et multiplexage MP4 (Mediabunny), écrit au fil de l'eau dans le stockage privé (OPFS) pour ne pas
 * saturer la mémoire. Repli : MediaRecorder (MP4 si le navigateur sait le faire, sinon WebM).
 */
import { Chrono, chaptersText, videoName, type Mark } from './chapters';
import { KEYFRAME_SECONDS, QUALITIES, type Quality, type QualitySpec } from './quality';
import { pickAudio } from './audio';
import { openVideoFile, saveChapters, saveSteps, type VideoFile } from './videos';

export type { Quality } from './quality';

export interface RecordOptions {
  mic: boolean;
  quality: Quality;
}

export interface Recording {
  name: string;
  size: number;
  ms: number;
  chapters: string;
  /** Moteur utilisé : WebCodecs (MP4 H.264) ou MediaRecorder. */
  engine: 'webcodecs' | 'mediarecorder';
  /** Repères des étapes (ms). */
  marks: Mark[];
}

/** Le navigateur sait-il capturer l'onglet ? (pas sur iPad : utiliser l'enregistrement d'écran d'iPadOS) */
export const canRecord = (): boolean =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices && 'getDisplayMedia' in navigator.mediaDevices;

interface Pausable {
  pause(): void;
  resume(): void;
}

export class Recorder {
  readonly chrono = new Chrono();
  marks: Mark[] = [];
  private stream: MediaStream | null = null;
  private mic: MediaStream | null = null;
  private file: VideoFile | null = null;
  private finish: (() => Promise<void>) | null = null;
  private sources: Pausable[] = [];
  private engine: Recording['engine'] = 'webcodecs';
  private title = '';

  get recording(): boolean {
    return this.chrono.running;
  }
  get paused(): boolean {
    return this.chrono.paused;
  }

  /** Démarre ; `onEnded` est appelé si l'utilisateur arrête le partage depuis le navigateur. */
  async start(opts: RecordOptions, title: string, onEnded: () => void): Promise<void> {
    if (this.recording) return;
    const size = QUALITIES[opts.quality];
    const display = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 30, width: { ideal: size.width }, height: { ideal: size.height }, displaySurface: 'browser' },
      audio: false,
      // options de Chrome : proposer d'abord l'onglet courant
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
      surfaceSwitching: 'exclude'
    } as DisplayMediaStreamOptions);
    this.stream = display;
    const video = display.getVideoTracks()[0];
    if (!video) throw new Error('Aucune image à enregistrer.');
    video.contentHint = 'text'; // privilégie la netteté du texte et des formules
    video.addEventListener('ended', onEnded, { once: true });
    if (opts.mic) {
      try {
        this.mic = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
        });
      } catch {
        this.mic = null; // micro refusé : on enregistre sans le son
      }
    }
    const audio = this.mic?.getAudioTracks()[0] ?? null;
    this.title = title;
    this.marks = [];
    try {
      await this.startWebCodecs(video, audio, size);
    } catch {
      await this.startMediaRecorder(video, audio, size);
    }
    this.chrono.start();
  }

  private async startWebCodecs(
    video: MediaStreamTrack,
    audio: MediaStreamTrack | null,
    size: QualitySpec
  ): Promise<void> {
    if (typeof VideoEncoder === 'undefined') throw new Error('WebCodecs indisponible');
    const mb = await import('./mp4');
    if (!(await mb.canEncodeVideo('avc', { width: size.width, height: size.height, bitrate: size.bitrate })))
      throw new Error('H.264 indisponible');
    // encodeur audio vérifié avec les vrais réglages du micro (sinon l'échec n'arrive qu'à la fin)
    const set = audio?.getSettings();
    const audioChoice = audio
      ? await pickAudio(mb.canEncodeAudio, size.audio, set?.channelCount ?? 1, set?.sampleRate ?? 48_000)
      : null;
    this.file = await openVideoFile(videoName(this.title, new Date(), 'mp4'));
    const target = this.file.writable
      ? new mb.StreamTarget(this.file.writable, { chunked: true })
      : new mb.BufferTarget();
    const output = new mb.Output({
      format: new mb.Mp4OutputFormat({ fastStart: this.file.writable ? false : 'in-memory' }),
      target
    });
    const v = new mb.MediaStreamVideoTrackSource(video as MediaStreamVideoTrack, {
      codec: 'avc',
      bitrate: size.bitrate,
      bitrateMode: 'variable',
      latencyMode: 'quality',
      // réglages de l'encodeur pour du texte (netteté plutôt que fluidité), si le navigateur les connaît
      contentHint: 'text',
      keyFrameInterval: KEYFRAME_SECONDS,
      sizeChangeBehavior: 'contain'
    });
    output.addVideoTrack(v, { frameRate: 30 });
    this.sources = [v];
    if (audio && audioChoice) {
      const a = new mb.MediaStreamAudioTrackSource(audio as MediaStreamAudioTrack, {
        codec: audioChoice.codec,
        bitrate: audioChoice.bitrate
      });
      output.addAudioTrack(a);
      this.sources.push(a);
    }
    await output.start();
    this.engine = 'webcodecs';
    const file = this.file;
    this.finish = async (): Promise<void> => {
      await output.finalize();
      if (target instanceof mb.BufferTarget && target.buffer)
        file.blob = new Blob([target.buffer], { type: 'video/mp4' });
    };
  }

  private async startMediaRecorder(
    video: MediaStreamTrack,
    audio: MediaStreamTrack | null,
    size: QualitySpec
  ): Promise<void> {
    const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
    const ext = mimeType.startsWith('video/mp4') ? 'mp4' : 'webm';
    this.file?.discard();
    this.file = await openVideoFile(videoName(this.title, new Date(), ext));
    const mr = new MediaRecorder(new MediaStream(audio ? [video, audio] : [video]), {
      mimeType,
      videoBitsPerSecond: size.bitrate,
      audioBitsPerSecond: size.audio
    });
    const file = this.file;
    const parts: Blob[] = [];
    const writer = file.writable?.getWriter() ?? null;
    let writes: Promise<void> = Promise.resolve();
    mr.ondataavailable = (e): void => {
      if (!e.data.size) return;
      if (writer) writes = writes.then(() => writer.write(e.data));
      else parts.push(e.data);
    };
    mr.start(1000);
    this.sources = [mr];
    this.engine = 'mediarecorder';
    this.finish = (): Promise<void> =>
      new Promise((ok) => {
        mr.onstop = (): void => {
          void writes.then(async () => {
            if (writer) await writer.close();
            else file.blob = new Blob(parts, { type: mimeType || 'video/webm' });
            ok();
          });
        };
        mr.stop();
      });
  }

  /** Nouveau chapitre (début d'une étape). */
  mark(title: string, step?: number): void {
    if (!this.recording) return;
    const t = this.chrono.elapsed;
    const last = this.marks[this.marks.length - 1];
    if (last?.title === title && last.step === step) return;
    this.marks.push(step === undefined ? { t, title } : { t, title, step });
  }

  pause(): void {
    if (!this.recording || this.paused) return;
    this.chrono.pause();
    for (const s of this.sources) s.pause();
  }

  resume(): void {
    if (!this.paused) return;
    this.chrono.resume();
    for (const s of this.sources) s.resume();
  }

  async stop(): Promise<Recording | null> {
    if (!this.recording || !this.file) return null;
    const ms = this.chrono.stop();
    try {
      await this.finish?.();
    } finally {
      for (const t of [...(this.stream?.getTracks() ?? []), ...(this.mic?.getTracks() ?? [])]) t.stop();
      this.stream = null;
      this.mic = null;
    }
    const chapters = chaptersText(this.marks, ms);
    const size = await this.file.size();
    await saveChapters(this.file.name, chapters);
    saveSteps(this.file.name, { ms, marks: this.marks });
    this.file.register(ms, chapters);
    const rec: Recording = { name: this.file.name, size, ms, chapters, engine: this.engine, marks: [...this.marks] };
    this.file = null;
    this.finish = null;
    this.sources = [];
    return rec;
  }
}
