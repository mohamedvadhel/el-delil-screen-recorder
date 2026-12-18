/** Connexion directe ou relais de même origine si le réseau bloque WebRTC. */
import { DESKTOP } from '../platform';
import { studioStream } from './window';
interface Events {
  status: (s: string) => void;
  invite?: (url: string, image: string, alternatives: { link: string; image: string }[]) => void;
  code: (s: string) => void;
  image?: (src: string) => void;
  video?: (stream: MediaStream | null) => void;
  connected: (active: boolean) => void;
  receive: (value: unknown) => void;
  ended: () => void;
}
interface Signal {
  type: string;
  id: string;
  link: string;
  image: string;
  alternatives: { link: string; image: string }[];
  code: string;
  description: RTCSessionDescriptionInit;
  candidate: RTCIceCandidateInit;
  payload: unknown;
}
export class Link {
  private key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) => v.toString(16).padStart(2, '0')).join('');
  private socket?: WebSocket;
  private peer: RTCPeerConnection | null = null;
  private data: RTCDataChannel | null = null;
  private stream?: MediaStream;
  private stopped = false;
  private retry = 0;
  private watchdog = 0;
  private id: string;
  private host: boolean;
  private candidates: RTCIceCandidateInit[] = [];
  private offline = () => {
    // La fermeture WebSocket peut attendre le réseau. Suspendre tout geste dès la coupure.
    this.socket?.close();
    this.reset();
    this.events.status('Réseau interrompu · reconnexion…');
  };
  private relay = false;
  private frameTimer = 0;
  private source?: HTMLVideoElement | undefined;
  private captureId = crypto.randomUUID?.() ?? '';

  constructor(
    private events: Events,
    invite?: string
  ) {
    this.host = invite === undefined;
    this.id = invite ?? '';
    const devices = navigator.mediaDevices as MediaDevices & { setCaptureHandleConfig?: (options: object) => void };
    if (!DESKTOP && this.host && window.top === window)
      devices.setCaptureHandleConfig?.({ handle: this.captureId, permittedOrigins: [location.origin] });
    window.addEventListener('offline', this.offline);
    this.connect();
  }
  private connect() {
    if (this.stopped) return;
    this.events.status('Connexion…');
    const url = new URL('/compagnon', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = (this.socket = new WebSocket(DESKTOP ? 'ws://127.0.0.1:4174/compagnon' : url));
    socket.onopen = () =>
      this.signal({ type: this.host ? (this.id ? 'host' : 'create') : 'guest', key: this.key, id: this.id });
    let pending = Promise.resolve();
    socket.onmessage = (e) => {
      pending = pending
        .then(async () => {
          if (!this.stopped && this.socket === socket && socket.readyState === WebSocket.OPEN)
            await this.receiveSignal(JSON.parse(e.data));
        })
        .catch(() => this.recover());
    };
    socket.onclose = (e) => {
      if (this.stopped) return;
      if (e.code === 4000 || !this.id || this.retry > 20) {
        this.events.status(
          !this.id
            ? DESKTOP
              ? 'Autorise le réseau local, puis réessaie ou utilise Edge.'
              : 'Serveur Compagnon indisponible. Ouvre Studio avec le serveur Compagnon.'
            : 'Invitation expirée ou session terminée.'
        );
        this.close();
        return;
      }
      this.reset();
      this.events.status('Réseau interrompu · reconnexion…');
      this.retry++;
      window.setTimeout(() => this.connect(), Math.min(4000, this.retry * 700));
    };
  }
  private signal(msg: object) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(msg));
  }
  private fallback() {
    if (this.stopped || this.relay || !this.socket || this.socket.readyState !== WebSocket.OPEN) return;
    this.reset();
    this.relay = true;
    this.retry = 0;
    this.events.status('Connecté par le serveur Studio');
    if (this.host && this.stream) {
      this.signal({ type: 'relay' });
      const video = (this.source = document.createElement('video'));
      video.muted = true;
      video.playsInline = true;
      video.srcObject = this.stream;
      // Une lecture interrompue parce que reset() a écarté cette vidéo (tablette partie entre-temps)
      // n’est pas un échec : seule la vidéo encore utilisée clôt la session.
      void video.play().catch(() => {
        if (this.source === video) this.close();
      });
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      this.frameTimer = window.setInterval(() => {
        if (!ctx || video.readyState < 2 || !video.videoWidth || !this.socket || this.socket.bufferedAmount > 131072)
          return;
        const width = Math.min(1440, video.videoWidth);
        const height = Math.round((width * video.videoHeight) / video.videoWidth);
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        ctx.drawImage(video, 0, 0, width, height);
        const image = canvas.toDataURL('image/jpeg', 0.74);
        const payload = image.length < 510000 ? image : canvas.toDataURL('image/jpeg', 0.35);
        if (payload.length < 510000) this.signal({ type: 'image', payload });
      }, 110);
    }
    this.events.connected(true);
  }
  private reset() {
    this.candidates = [];
    this.relay = false;
    clearInterval(this.frameTimer);
    if (this.source) this.source.srcObject = null;
    this.source = undefined;
    clearTimeout(this.watchdog);
    const peer = this.peer;
    this.peer = null;
    this.data = null;
    peer?.close();
    this.events.video?.(null);
    this.events.connected(false);
  }
  private recover() {
    if (this.stopped || this.relay || this.socket?.readyState !== WebSocket.OPEN) return;
    this.events.status('Liaison interrompue · reconnexion…');
    this.reset();
    if (this.host && this.stream) this.fallback();
    else this.signal({ type: 'restart' });
  }
  private bind(channel: RTCDataChannel) {
    this.data = channel;
    channel.onopen = () => {
      if (this.data !== channel) return;
      clearTimeout(this.watchdog);
      this.retry = 0;
      this.events.status('Connecté');
      this.events.connected(true);
    };
    channel.onmessage = (e) => {
      if (this.data !== channel || typeof e.data !== 'string' || e.data.length > 131072) return;
      try {
        this.events.receive(JSON.parse(e.data));
      } catch {
        this.close();
      }
    };
    channel.onclose = () => {
      if (this.data === channel) this.recover();
    };
  }
  private start() {
    this.reset();
    this.events.status('Connexion directe…');
    const peer = (this.peer = new RTCPeerConnection({ iceServers: [] }));
    peer.ontrack = (e) => {
      if (peer === this.peer) this.events.video?.(new MediaStream([e.track]));
    };
    peer.ondatachannel = (e) => {
      if (!this.host && peer === this.peer) this.bind(e.channel);
    };
    peer.onicecandidate = (e) => {
      if (this.peer === peer && e.candidate) this.signal({ type: 'ice', candidate: e.candidate });
    };
    peer.onconnectionstatechange = () => {
      if (peer !== this.peer) return;
      if (peer.connectionState === 'failed') this.recover();
      else if (peer.connectionState === 'disconnected') {
        window.setTimeout(() => {
          if (this.peer === peer && peer.connectionState === 'disconnected') this.recover();
        }, 3500);
      }
    };
    if (this.host)
      this.watchdog = window.setTimeout(() => {
        if (this.peer === peer) this.fallback();
      }, 4500);
    return peer;
  }
  private async offer() {
    if (!this.stream || this.stopped) return;
    const peer = this.start();
    for (const track of this.stream.getVideoTracks()) peer.addTrack(track, this.stream);
    this.bind(peer.createDataChannel('tableau'));
    await peer.setLocalDescription(await peer.createOffer());
    if (this.peer === peer) this.signal({ type: 'offer', description: peer.localDescription });
  }
  private async receiveSignal(msg: Signal) {
    switch (msg.type) {
      case 'relay':
        if (!this.host) this.fallback();
        break;
      case 'packet':
        if (this.relay) this.events.receive(msg.payload);
        break;
      case 'image':
        if (
          this.relay &&
          !this.host &&
          typeof msg.payload === 'string' &&
          msg.payload.startsWith('data:image/jpeg;base64,')
        )
          this.events.image?.(msg.payload);
        break;
      case 'invite':
        this.id = msg.id;
        this.events.invite?.(msg.link, msg.image, msg.alternatives);
        this.events.status('Invitation valable deux minutes.');
        break;
      case 'paired':
        this.events.code(msg.code);
        this.events.status(
          this.host ? 'Compare le code avec celui de la tablette.' : 'Confirme ce code sur l’ordinateur.'
        );
        if (this.host && this.stream) {
          this.signal({ type: 'accept' });
          await this.offer();
        }
        break;
      case 'retry':
        this.events.status('Capture interrompue. Réessaie sur le PC.');
        break;
      case 'offline':
        this.reset();
        this.events.status('Appareil hors ligne · attente de reconnexion…');
        break;
      case 'restart':
        if (this.host && this.stream) this.fallback();
        break;
      case 'offer': {
        if (this.host) return;
        if (!window.RTCPeerConnection) return this.signal({ type: 'restart' });
        const peer = this.start();
        await peer.setRemoteDescription(msg.description);
        await peer.setLocalDescription(await peer.createAnswer());
        if (peer === this.peer) this.signal({ type: 'answer', description: peer.localDescription });
        break;
      }
      case 'answer':
        if (this.host && this.peer) {
          const peer = this.peer;
          await peer.setRemoteDescription(msg.description);
          for (const ice of this.candidates.splice(0)) await peer.addIceCandidate(ice);
        }
        break;
      case 'ice':
        if (this.peer?.remoteDescription) await this.peer.addIceCandidate(msg.candidate);
        else if (this.peer && this.candidates.length < 64) this.candidates.push(msg.candidate);
        break;
    }
  }
  retryCapture() {
    this.signal({ type: 'retry' });
  }
  async accept() {
    const stream = DESKTOP
      ? await studioStream()
      : await navigator.mediaDevices.getDisplayMedia({
          video: { displaySurface: 'browser', frameRate: 24 },
          audio: false,
          preferCurrentTab: true,
          selfBrowserSurface: 'include',
          surfaceSwitching: 'exclude'
        } as DisplayMediaStreamOptions);
    const track = stream.getVideoTracks()[0];
    const capture = track as MediaStreamTrack & { getCaptureHandle?: () => { handle?: string } | null };
    if (
      this.stopped ||
      !track ||
      (!DESKTOP &&
        (track.getSettings().displaySurface !== 'browser' ||
          (capture.getCaptureHandle && capture.getCaptureHandle()?.handle !== this.captureId)))
    ) {
      stream.getTracks().forEach((t) => t.stop());
      throw Error('Capture indisponible');
    }
    track.contentHint = 'detail';
    track.onended = () => this.close();
    this.stream = stream;
    this.signal({ type: 'accept' });
    try {
      await this.offer();
    } catch {
      this.fallback();
    }
  }
  send(value: object) {
    if (this.relay) {
      this.signal({ type: 'packet', payload: value });
      return;
    }
    if (this.data?.readyState !== 'open') return;
    const text = JSON.stringify(value);
    if (
      this.data.bufferedAmount > 524288 ||
      new Blob([text]).size > Math.min(131072, this.peer?.sctp?.maxMessageSize || 65536)
    ) {
      this.recover();
      return;
    }
    try {
      this.data.send(text);
    } catch {
      this.recover();
    }
  }
  close() {
    if (this.stopped) return;
    this.stopped = true;
    window.removeEventListener('offline', this.offline);
    this.signal({ type: 'end' });
    if (!DESKTOP && this.host && window.top === window)
      (
        navigator.mediaDevices as MediaDevices & { setCaptureHandleConfig?: (options: object) => void }
      ).setCaptureHandleConfig?.({});
    this.socket?.close();
    this.reset();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.events.ended();
  }
}
