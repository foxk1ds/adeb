// Домбыра үніне ұқсатылған дыбыс — Web Audio синтезі (Карплюс–Стронг шерту әдісі).
// Бұл нақты жазба емес: дыбыс браузерде кодпен жасалады.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let timer = 0;
let step = 0;
const cache = new Map<number, AudioBuffer>();

function pluckBuffer(freq: number): AudioBuffer {
  const hit = cache.get(freq);
  if (hit) return hit;
  const c = ctx!;
  const len = Math.floor(c.sampleRate * 2.2);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const out = buf.getChannelData(0);
  const period = Math.round(c.sampleRate / freq);
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const next = (idx + 1) % period;
    const v = ring[idx];
    ring[idx] = 0.4985 * (v + ring[next]); // өшу + жұмсарту
    out[i] = v;
    idx = next;
  }
  cache.set(freq, buf);
  return buf;
}

function pluck(freq: number, when: number, vol = 0.5) {
  if (!ctx || !master) return;
  const src = ctx.createBufferSource();
  src.buffer = pluckBuffer(freq);
  const g = ctx.createGain();
  g.gain.value = vol;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 2400;
  src.connect(f).connect(g).connect(master);
  src.start(when);
}

// Екі ішекті «қағыс»: төменгі ішек (D) бурдон, жоғарғы ішекте әуен.
const D3 = 146.83;
const melody = [293.66, 0, 261.63, 293.66, 349.23, 0, 329.63, 293.66, 261.63, 0, 220, 261.63, 293.66, 0, 0, 220];
const accents = [1, 0.35, 0.6, 0.35];

function tick() {
  if (!ctx) return;
  const t = ctx.currentTime + 0.05;
  const m = melody[step % melody.length];
  const a = accents[step % 4];
  pluck(D3, t, 0.28 * a);
  if (m) pluck(m, t + 0.012, 0.32 * a);
  step++;
}

export const sound = {
  async start() {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
    }
    await ctx.resume();
    master!.gain.cancelScheduledValues(ctx.currentTime);
    master!.gain.setValueAtTime(master!.gain.value, ctx.currentTime);
    master!.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 1.2);
    clearInterval(timer);
    timer = window.setInterval(tick, 230);
  },
  stop() {
    clearInterval(timer);
    timer = 0;
    if (ctx && master) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
    }
  },
  /** Фонарь ашылғанда немесе тілек ұшқанда — бір шерту (дыбыс қосулы болса ғана). */
  chime(high = false) {
    if (!ctx || ctx.state !== 'running' || !timer) return;
    const t = ctx.currentTime + 0.02;
    pluck(high ? 587.33 : 440, t, 0.5);
    pluck(high ? 880 : 659.25, t + 0.09, 0.35);
  },
};

// Қойынды жасырын болса, дыбысты уақытша тоқтатамыз.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (timer) ctx.resume();
  });
}
