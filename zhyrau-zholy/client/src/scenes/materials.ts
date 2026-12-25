// Кодпен жасалған PBR беттер (киіз, ағаш, тас, жер, жартас, су): түс, нормаль және кедір-бұдыр карталары.
import * as THREE from 'three';
import { world } from '../lib/store';

// ——— Шу (тайлдалатын) ———
const N = 256;
const lattice = new Float32Array(N * N);
{
  let s = 1693; // тұрақты тұқым: әр ашқанда бірдей көрініс
  for (let i = 0; i < lattice.length; i++) {
    // mulberry32: қатарлар арасында байланыс жоқ (әйтпесе текстурада жолақ шығады)
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    lattice[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
const wrap = (v: number, p: number) => ((v % p) + p) % p;
export function noise(x: number, y: number, per = N) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const x0 = wrap(xi, per), x1 = wrap(xi + 1, per), y0 = wrap(yi, per) * N, y1 = wrap(yi + 1, per) * N;
  const a = lattice[y0 + x0], b = lattice[y0 + x1], c = lattice[y1 + x0], d = lattice[y1 + x1];
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
}
export function fbm(x: number, y: number, oct = 5, per = N) {
  let s = 0, a = 0.5, n = 0;
  for (let o = 0; o < oct; o++) {
    s += a * noise(x, y, per);
    n += a;
    a *= 0.5;
    x *= 2;
    y *= 2;
    per = Math.min(N, per * 2);
  }
  return s / n;
}
/** Қырлы шу: тау жоталары үшін */
export function ridged(x: number, y: number, oct = 6) {
  let s = 0, a = 0.5, prev = 1;
  for (let o = 0; o < oct; o++) {
    const r = 1 - Math.abs(2 * noise(x, y) - 1);
    const v = r * r;
    s += v * a * prev;
    prev = v;
    a *= 0.5;
    x = x * 2.03 + 17.3;
    y = y * 2.03 + 9.1;
  }
  return s;
}

// ——— Беттер: [биіктік, жарықтық, кедір-бұдыр], u,v — 0..1 ———
type Kind = 'felt' | 'wood' | 'stone' | 'ground' | 'rock' | 'water';
const recipes: Record<Kind, { relief: number; at: (u: number, v: number) => [number, number, number] }> = {
  felt: {
    relief: 1.6,
    at: (u, v) => {
      const fibre = fbm(u * 64, v * 64, 3, 64), blot = fbm(u * 5, v * 5, 4, 5);
      return [fibre * 0.7 + blot * 0.8, 0.68 + blot * 0.32 + (fibre - 0.5) * 0.16, 0.95];
    },
  },
  wood: {
    relief: 2.2,
    at: (u, v) => {
      const warp = fbm(u * 4, v * 3, 3, 4);
      const grain = fbm(u * 48, v * 3 + warp, 3, 48);
      const ring = 0.5 + 0.5 * Math.sin((u * 8 + warp * 1.6) * Math.PI * 2);
      return [grain * 0.9 + ring * 0.2, 0.42 + grain * 0.5 + ring * 0.16, 0.55 + grain * 0.35];
    },
  },
  stone: {
    relief: 4,
    at: (u, v) => {
      const big = fbm(u * 6, v * 6, 5, 6), grit = fbm(u * 60, v * 60, 2, 60);
      const pit = Math.max(0, 0.36 - noise(u * 38, v * 38, 38)) * 1.8;
      const crack = Math.max(0, 1 - Math.abs(fbm(u * 5 + 3, v * 5, 4, 5) - 0.5) * 42);
      return [big + grit * 0.22 - pit * 0.5 - crack * 0.25, 0.42 + big * 0.62 + (grit - 0.5) * 0.22 - pit * 0.4 - crack * 0.22, 0.9];
    },
  },
  ground: {
    relief: 3.2,
    at: (u, v) => {
      const big = fbm(u * 7, v * 7, 5, 7), fine = fbm(u * 70, v * 70, 2, 70);
      const clod = fbm(u * 24, v * 24, 3, 24);
      return [big * 0.9 + fine * 0.3 + clod * 0.5, 0.3 + big * 0.5 + clod * 0.36 + (fine - 0.5) * 0.3, 0.96];
    },
  },
  rock: {
    relief: 6,
    at: (u, v) => {
      const a = fbm(u * 5, v * 5, 6, 5), r = 1 - Math.abs(2 * fbm(u * 8, v * 8, 5, 8) - 1);
      const f = fbm(u * 50, v * 50, 2, 50);
      return [r * 0.9 + f * 0.25, 0.5 + r * 0.32 + (a - 0.5) * 0.3 + (f - 0.5) * 0.2, 0.92];
    },
  },
  water: { relief: 2, at: (u, v) => [fbm(u * 9, v * 9, 4, 9), 1, 0.1] },
};

type Maps = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture };
const cache = new Map<Kind, Maps>();

function build(kind: Kind): Maps {
  const S = world.mobile ? 256 : 512;
  const { relief, at } = recipes[kind];
  const h = new Float32Array(S * S);
  const col = new Uint8Array(S * S * 4), nor = new Uint8Array(S * S * 4), rou = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const [hh, c, r] = at(x / S, y / S);
      h[i] = hh;
      col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = Math.min(1, Math.max(0, c)) * 255;
      rou[i * 4 + 1] = Math.min(1, r) * 255;
      col[i * 4 + 3] = rou[i * 4 + 3] = 255;
    }
  const k = (relief * S) / 128;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const dx = (h[y * S + ((x + S - 1) % S)] - h[y * S + ((x + 1) % S)]) * k;
      const dy = (h[((y + S - 1) % S) * S + x] - h[((y + 1) % S) * S + x]) * k;
      const l = 1 / Math.hypot(dx, dy, 1);
      nor.set([(dx * l * 0.5 + 0.5) * 255, (dy * l * 0.5 + 0.5) * 255, (l * 0.5 + 0.5) * 255, 255], i * 4);
    }
  const tex = (data: Uint8Array, srgb = false) => {
    const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, S, S);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: tex(col, true), normalMap: tex(nor), roughnessMap: tex(rou) };
}

/** Бет карталары; ru, rv — қайталану, turn — талшықты 90° бұру (сақина мен түтік үшін). */
export function surface(kind: Kind, ru = 1, rv = 1, turn = false): Maps {
  let base = cache.get(kind);
  if (!base) cache.set(kind, (base = build(kind)));
  const use = (t: THREE.Texture) => {
    const c = t.clone();
    c.repeat.set(ru, rv);
    if (turn) c.rotation = Math.PI / 2;
    c.needsUpdate = true;
    return c;
  };
  return { map: use(base.map), normalMap: use(base.normalMap), roughnessMap: use(base.roughnessMap) };
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Басқұр: қызыл алаңдағы «қошқар мүйіз» */
export function bandTexture(repeat: number, field = '#8c2318', ink = '#ecdcb8') {
  const t = canvasTexture(256, 256, (g) => {
    g.fillStyle = field;
    g.fillRect(0, 0, 256, 256);
    // тоқыма жіптері
    for (let y = 0; y < 256; y += 3) {
      g.fillStyle = `rgba(0,0,0,${0.06 + 0.1 * noise(y * 0.7, 3)})`;
      g.fillRect(0, y, 256, 1);
    }
    g.fillStyle = ink;
    g.fillRect(0, 12, 256, 8);
    g.fillRect(0, 236, 256, 8);
    g.strokeStyle = ink;
    g.lineWidth = 13;
    g.lineCap = 'round';
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        g.save();
        g.translate(128, 128);
        g.scale(sx, sy);
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(26, -8, 34, -84, 70, -80);
        g.bezierCurveTo(108, -74, 104, -22, 74, -26);
        g.bezierCurveTo(54, -30, 60, -54, 74, -52);
        g.stroke();
        g.restore();
      }
    g.fillStyle = '#d99a3a';
    g.beginPath();
    g.moveTo(128, 100);
    g.lineTo(150, 128);
    g.lineTo(128, 156);
    g.lineTo(106, 128);
    g.fill();
  });
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(repeat, 1);
  return t;
}

/** Қағаз шам: төменгі жағы ыстық, қабырғалары мен талшығы көрінеді */
export function paperTexture() {
  return canvasTexture(256, 256, (g) => {
    const grd = g.createLinearGradient(0, 256, 0, 0);
    grd.addColorStop(0, '#fff3d0');
    grd.addColorStop(0.32, '#f2b878');
    grd.addColorStop(0.75, '#a85f34');
    grd.addColorStop(1, '#4e2614');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i++) {
      g.strokeStyle = `rgba(${i % 2 ? '255,240,210' : '90,40,15'},0.09)`;
      const x = Math.random() * 256, y = Math.random() * 256;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.random() * 30 - 15, y + Math.random() * 12 - 6);
      g.stroke();
    }
    g.fillStyle = 'rgba(60,24,8,0.55)';
    for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 2, 256);
  });
}

/** Ай беті: теңіздер мен кратерлер */
export function moonTexture() {
  const S = 256;
  return canvasTexture(S, S, (g) => {
    const im = g.createImageData(S, S);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = (x / S) * 2 - 1, v = (y / S) * 2 - 1, r = Math.hypot(u, v);
        const maria = THREE.MathUtils.smoothstep(fbm(u * 2.2 + 9, v * 2.2 + 4, 5), 0.42, 0.62);
        const c = (0.98 - maria * 0.34 + (fbm(u * 16 + 40, v * 16 + 40, 3) - 0.5) * 0.24) * (1 - r * r * 0.18);
        im.data.set([c * 250, c * 243, c * 226, 255 * (1 - THREE.MathUtils.smoothstep(r, 0.955, 0.985))], (y * S + x) * 4);
      }
    g.putImageData(im, 0, 0);
  });
}

/** Бұлт пен мұнар: шеттері жыртық жұмсақ пішін */
export function cloudTexture(seed: number) {
  const S = 256;
  return canvasTexture(S, S, (g) => {
    const im = g.createImageData(S, S);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = (x / S) * 2 - 1, v = (y / S) * 2 - 1;
        const n = fbm(u * 2.4 + seed * 7 + 20, v * 3 + seed * 3 + 20, 6);
        const a = THREE.MathUtils.smoothstep(n + 0.42 * (1 - Math.hypot(u, v * 1.15)) - 0.42, 0, 0.42) * THREE.MathUtils.smoothstep(1 - Math.hypot(u, v), 0, 0.35);
        const l = 200 + 55 * THREE.MathUtils.clamp(0.5 - v * 0.8 + (n - 0.5), 0, 1);
        im.data.set([l, l, l, a * 255], (y * S + x) * 4);
      }
    g.putImageData(im, 0, 0);
  });
}
