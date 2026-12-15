// Sound is made in the page (no audio files). Browsers only allow it after a click, so nothing plays until unlock().
export const gainFor = (distance: number) => Math.max(0, Math.min(1, 1 - distance / 150));

export type Audio = { unlock(): void; blast(distance: number): void; shot(distance: number): void; rumble(on: boolean): void; mute(on: boolean): void; muted(): boolean };

const KEY = 'office-muted';
const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const write = (m: boolean) => { try { localStorage.setItem(KEY, m ? '1' : '0'); } catch { /* not remembered */ } };

export function createAudio(): Audio {
  const g = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  let ctx: AudioContext | null = null, hum: GainNode | null = null, humOn = false, muted = read(), noise: AudioBuffer | null = null;

  const burst = (dur: number, freq: number, vol: number) => {
    if (!ctx || !noise) return;
    const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), env = ctx.createGain(), t = ctx.currentTime;
    src.buffer = noise; lp.type = 'lowpass'; lp.frequency.value = freq;
    env.gain.setValueAtTime(vol, t); env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp).connect(env).connect(ctx.destination); src.start(t); src.stop(t + dur);
  };
  const thump = (vol: number) => {
    if (!ctx) return;
    const o = ctx.createOscillator(), env = ctx.createGain(), t = ctx.currentTime;
    o.frequency.setValueAtTime(75, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.7);
    env.gain.setValueAtTime(vol, t); env.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(env).connect(ctx.destination); o.start(t); o.stop(t + 0.9);
  };

  return {
    unlock() {
      if (!Ctor) return;
      if (!ctx) {
        ctx = new Ctor();
        noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        hum = ctx.createGain(); hum.gain.value = 0; hum.connect(ctx.destination);
        const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 42; o.connect(hum); o.start();
      }
      void ctx.resume();
      if (hum) hum.gain.value = humOn && !muted ? 0.025 : 0;
    },
    blast(distance) { const v = gainFor(distance); if (!ctx || muted || v < 0.02) return; burst(2.2, 500, v * 0.9); thump(v * 0.8); },
    shot(distance) { const v = gainFor(distance); if (!ctx || muted || v < 0.05) return; burst(0.14, 4000, v * 0.3); },
    rumble(on) { humOn = on; if (hum) hum.gain.value = on && !muted ? 0.025 : 0; },
    mute(on) { muted = on; write(on); if (hum) hum.gain.value = humOn && !muted ? 0.025 : 0; },
    muted: () => muted,
  };
}

export const audio = createAudio();
