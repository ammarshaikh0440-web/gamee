// Tiny chiptune SFX synth — no audio files needed.

export class Sfx {
  private ctx: AudioContext | null = null;
  muted = false;

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
  }

  private tone(freq: number, dur: number, type: OscillatorType = "square", vol = 0.05, slideTo?: number, delay = 0) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, vol = 0.08, delay = 0, lowpass = 1200) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  swing() {
    this.noise(0.12, 0.06, 0, 2400);
    this.tone(520, 0.1, "square", 0.025, 180);
  }
  hit() {
    this.tone(220, 0.06, "square", 0.05, 110);
    this.noise(0.05, 0.05, 0, 900);
  }
  kill() {
    this.tone(340, 0.16, "square", 0.05, 70);
    this.noise(0.12, 0.05, 0, 700);
  }
  hurt() {
    this.tone(130, 0.22, "sawtooth", 0.07, 60);
  }
  fortHit() {
    this.tone(90, 0.16, "square", 0.06, 45);
    this.noise(0.1, 0.07, 0, 500);
  }
  heart() {
    this.tone(520, 0.09, "sine", 0.06);
    this.tone(780, 0.12, "sine", 0.06, undefined, 0.08);
  }
  levelUp() {
    const notes = [392, 523, 659, 784];
    notes.forEach((n, i) => this.tone(n, 0.12, "square", 0.045, undefined, i * 0.09));
  }
  bossRoar() {
    this.tone(70, 0.5, "sawtooth", 0.08, 40);
    this.noise(0.4, 0.06, 0.05, 400);
  }
  gameOver() {
    const notes = [330, 262, 196, 131];
    notes.forEach((n, i) => this.tone(n, 0.28, "triangle", 0.07, undefined, i * 0.22));
  }
  uiClick() {
    this.tone(660, 0.05, "square", 0.04);
  }
}
