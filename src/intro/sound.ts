// The intro's sound: one finished mix (public/intro/intro.mp3; how it was made and who recorded what is in
// scripts/intro). Browsers, iPhones above all, allow sound only after a tap, so nothing plays until then: the mix
// then joins the film at the moment it has reached, and from there the film follows the sound's own clock.
/**
 * iPhone: Web Audio follows the ring/silent switch, so with the switch on silent nothing is heard. A playing
 * <audio> element (even silence) moves the page into the media audio session, which ignores the switch, the same
 * way videos do. Safari 17+ also lets a page ask for that directly (navigator.audioSession).
 */
function silentWavUrl(): string {
  const sr = 8000;
  const n = sr; // one second of silence, looped
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF');
  v.setUint32(4, 36 + n * 2, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, 'data');
  v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
let keepAlive: HTMLAudioElement | null = null;
function enterMediaAudioSession() {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'playback';
  } catch {
    /* not supported */
  }
  try {
    if (!keepAlive) {
      keepAlive = new Audio(silentWavUrl());
      keepAlive.loop = true;
      keepAlive.setAttribute('playsinline', '');
      keepAlive.preload = 'auto';
    }
    void keepAlive.play().catch(() => {});
  } catch {
    /* no <audio>: Web Audio still works when the switch isn't on silent */
  }
}
let releaseTimer = 0;
/**
 * Hand the media session back and stop the silent loop. Safe to call any time: the app also calls it when it goes to
 * the background outside the intro, since a 'playback' session with a playing <audio> keeps an
 * iPhone page running (and audible) in the background.
 */
export function releaseMediaAudioSession() {
  window.clearTimeout(releaseTimer);
  releaseTimer = 0;
  try {
    keepAlive?.pause();
  } catch {
    /* ignore */
  }
  try {
    // hand the session back to the default
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession && nav.audioSession.type === 'playback') nav.audioSession.type = 'auto';
  } catch {
    /* not supported */
  }
}

const FILE = '/intro/intro.mp3';
export class IntroSound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private src: AudioBufferSourceNode | null = null;
  private data: Promise<ArrayBuffer | null> | null = null;
  private mix: AudioBuffer | null = null;
  private from = 0; // the context's time at the film's zero
  on = false;
  private asked = 0;

  load() {
    this.data ??= fetch(FILE).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  }
  /** Where the sound is in the film, or null while it isn't playing. */
  time(): number | null {
    return this.src && this.ctx?.state === 'running' ? this.ctx.currentTime - this.from : null;
  }

  /** Start without a tap where the browser allows it (desktop Chrome on a site you've used; never an iPhone). */
  async tryAutostart(film: () => number | null): Promise<boolean> {
    try {
      if (!window.AudioContext || this.on) return this.on;
      const probe = new AudioContext();
      if (probe.state !== 'running') await Promise.race([probe.resume(), new Promise((r) => setTimeout(r, 150))]);
      const ok = probe.state === 'running';
      void probe.close().catch(() => {});
      return ok ? this.enable(film) : false;
    } catch {
      return false;
    }
  }

  /** Must be called inside a tap. film() says where the picture is, null if it hasn't begun. False if the browser has no Web Audio. */
  enable(film: () => number | null): boolean {
    try {
      enterMediaAudioSession(); // inside the tap, before anything else
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
      }
      const ctx = this.ctx;
      void ctx.resume();
      const s = ctx.createBufferSource(); // one silent sample inside the tap, so iOS really unlocks
      s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      s.connect(ctx.destination);
      s.start();
      this.on = true;
      this.load();
      const ask = ++this.asked; // one tap can arrive as two events: only the last one starts it
      void this.data!.then(async (d) => {
        if (!d) return;
        this.mix ??= await ctx.decodeAudioData(d.slice(0));
        const t = film();
        if (this.on && this.ctx === ctx && ask === this.asked && t !== null) this.seek(t);
      }).catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  /** Play from this moment of the film. */
  seek(t: number) {
    this.stop();
    if (!this.on || !this.ctx || !this.master || !this.mix || t >= this.mix.duration) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(0, now);
    this.master.gain.linearRampToValueAtTime(1, now + (t < 0.1 ? 0.01 : 0.18));
    this.src = this.ctx.createBufferSource();
    this.src.buffer = this.mix;
    this.src.connect(this.master);
    this.src.start(now, Math.max(0, t));
    this.from = now - t;
  }
  private stop() {
    try {
      this.src?.stop();
    } catch {
      /* already over */
    }
    this.src = null;
  }

  disable() {
    this.on = false;
    this.stop();
    releaseMediaAudioSession();
  }
  /** Pause and resume follow the intro's tap-to-pause. */
  pause() {
    if (this.ctx && this.on) void this.ctx.suspend();
  }
  resume() {
    if (this.ctx && this.on) void this.ctx.resume();
  }

  /** The intro is closing: fade to nothing, or let the last chord ring out. */
  end(fadeSeconds = 0.4) {
    const ctx = this.ctx;
    if (!ctx || !this.master) {
      if (!releaseTimer) releaseMediaAudioSession();
      return;
    }
    const t = ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(0, t + fadeSeconds);
    window.setTimeout(() => void ctx.close().catch(() => {}), (fadeSeconds + 0.3) * 1000);
    this.ctx = null;
    this.src = null;
    this.on = false;
    window.clearTimeout(releaseTimer);
    releaseTimer = window.setTimeout(releaseMediaAudioSession, (fadeSeconds + 0.2) * 1000);
  }
}

/** Sound is opt-in; remember the choice for next time (the next visit still needs a tap to start). */
const KEY = 'py-tutor.intro.sound';
export function soundWanted(): boolean {
  try {
    return localStorage.getItem(KEY) !== '0'; // on unless they turned it off
  } catch {
    return true;
  }
}
export function rememberSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* ignore */
  }
}
