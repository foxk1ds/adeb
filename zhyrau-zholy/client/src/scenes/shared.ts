// 3D сахналарға ортақ: камера жолы, жер бедері, кодпен салынған текстуралар, бөлшектер шейдері.
import * as THREE from 'three';
import { world } from '../lib/store';

/** 1 — кең экран (панель сол жақта), 0 — телефон (панель төменде) */
const side = () => (world.mobile ? 0 : 1);

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// ——— Түстер ———
export const C = {
  night: new THREE.Color('#0B1026'),
  indigo: new THREE.Color('#1C2550'),
  gold: new THREE.Color('#E8B04B'),
  fire: new THREE.Color('#D9622B'),
  warm: new THREE.Color('#F4EBD9'),
  dawn: new THREE.Color('#F2A07B'),
  cold: new THREE.Color('#7FA2FF'),
};

// ——— Жер бедері ———
export function groundHeight(x: number, z: number) {
  const base = Math.sin(x * 0.05) * 1.2 + Math.sin(z * 0.04 + x * 0.02) * 1.5 + Math.sin(x * 0.13 + z * 0.11) * 0.45;
  const pathMask = smooth(5, 20, Math.abs(x));
  const hills = smooth(45, 170, Math.abs(x)) * 14 * (0.55 + 0.45 * Math.sin(z * 0.021 + x * 0.01));
  let h = base * (0.25 + 0.75 * pathMask) + hills;
  // көл орны: жағасы ирек, айналасы судан биік
  const th = Math.atan2(z - LAKE.z, x - LAKE.x);
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z) * (1 + 0.09 * Math.sin(th * 3 + 1) + 0.05 * Math.sin(th * 7));
  h = THREE.MathUtils.lerp(Math.max(h, 0.25), h, smooth(LAKE.r + 4, LAKE.r + 16, dl));
  h = THREE.MathUtils.lerp(-0.6, h, smooth(LAKE.r - 1, LAKE.r + 5, dl));
  return h;
}

// ——— Сахна орындары ———
export const YURT = new THREE.Vector3(3.8, 0, -1.8);
export const FIRE = new THREE.Vector3(1.6, 0, 2.2);
export const SHANYRAK = new THREE.Vector3(0, 7.2, -100);
export const LADDER = new THREE.Vector3(0, 0, -142);
export const LANTERNS = new THREE.Vector3(0, 0, -186);
export const MOUNTAIN = new THREE.Vector3(-18, 0, -272);
export const LAKE = { x: -9, z: -234, r: 9 };

export const STONES = [0, 1, 2, 3, 4].map((k) => {
  const z = -18 - 46 * ((k + 0.5) / 5) - 6.5;
  const x = k % 2 ? 3.6 : 2.5; // панель сол жақта, тастар оң жақта
  return new THREE.Vector3(x, 0, z);
});

export const LADDER_STEPS = 15;
export function stepPos(k: number, out = new THREE.Vector3()) {
  const a = k * 0.62 + 0.9;
  return out.set(LADDER.x + Math.cos(a) * 4.3, 1.2 + k * 1.55, LADDER.z + Math.sin(a) * 4.3);
}

export function lanternPos(i: number, out = new THREE.Vector3()) {
  if (world.mobile) {
    // тар экранда — екі қатар
    const row = i < 6 ? 0 : 1;
    const col = row ? i - 6 - 2 : i - 2.5;
    return out.set(LANTERNS.x + col * 0.78, 5.9 - row * 1.25 + (i % 2) * 0.15, LANTERNS.z);
  }
  const d = i - 5;
  return out.set(LANTERNS.x + d * 1.2, 4.2 + Math.abs(d) * 0.32 + Math.sin(i * 1.7) * 0.5, LANTERNS.z - Math.abs(d) * 0.35);
}

// ——— Камера жолы: әр станцияның көрінісі (pos, look), l — бөлім ішіндегі прогресс ———
const v = new THREE.Vector3();
export function pose(i: number, l: number, pos: THREE.Vector3, look: THREE.Vector3) {
  switch (i) {
    case 0:
      pos.set(0.6, 2.1, 9.5);
      look.set(-0.9 + 3.6 * (1 - side()), 2.3 + 1.1 * (1 - side()), -1.5);
      break;
    case 1: {
      const z = -18 - 46 * l;
      const k = Math.min(4, Math.floor(l * 5));
      if (world.mobile) {
        // мәтін төменде, сондықтан тас экранның жоғарғы жартысында тұрады
        pos.set(STONES[k].x - 1.4, 2.1, z);
        look.set(STONES[k].x + 0.75, -1.9, z - 10);
      } else {
        pos.set(0, 1.9, z);
        look.set(STONES[k].x * 0.45, 1.6, z - 10);
      }
      break;
    }
    case 2:
      pos.set(0, 3.2, -84);
      look.set(0, 6.6, -100);
      break;
    case 3: {
      stepPos(l * (LADDER_STEPS - 1), v);
      // кең экранда панель сол жақта — баспалдақ оң жақта көрінеді
      pos.set(LADDER.x - 3.5 * side(), v.y + 1.4, LADDER.z + 15);
      look.set(LADDER.x - 4 * side(), v.y + 1.2, LADDER.z);
      break;
    }
    case 4:
      if (world.mobile) {
        pos.set(0.25, 4.4, -172.6);
        look.set(0.25, 3.1, -186);
      } else {
        pos.set(-3.4, 5.2, -173);
        look.set(-3.4, 5.4, -186);
      }
      break;
    case 5:
      pos.set(-6 - l * 0.6, 7.2, -207 - l * 3);
      look.set(-15 - 9 * side(), 12.5, -258);
      break;
    case 6:
      pos.set(-4, 4.4, -214);
      look.set(-26, 8, -292);
      break;
    case 7:
      pos.set(7, 4.8, -216);
      look.set(24, 8.5, -292);
      break;
    default:
      pos.set(6, 8.5, -224);
      look.set(14, 8.5, -400);
  }
}

// ——— Кодпен салынған текстуралар ———
export function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', fall = 4.5) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  // экспонента тәрізді өшу: шеті көрінбейді
  const alpha = parseFloat(inner.match(/([\d.]+)\)$/)![1]);
  if (/,\s*0\)$/.test(outer)) for (let i = 0; i <= 10; i++) grd.addColorStop(i / 10, inner.replace(/[\d.]+\)$/, `${(alpha * Math.exp(-fall * (i / 10)) * (1 - i / 10)).toFixed(4)})`));
  else {
    grd.addColorStop(0, inner);
    grd.addColorStop(1, outer);
  }
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Шеті анық дөңгелек (Күн) */
export function discTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.filter = 'blur(2px)';
  g.beginPath();
  g.arc(128, 128, 96, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
}

/** Мәтінді canvas-қа жазып, текстура жасайды (шрифт жинақта бар). */
export function textTexture(text: string, { w = 256, h = 256, size = 120, color = '#F4EBD9', font = 'Yeseva One', wrap = 0 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${size}px "${font}", serif`;
  const lines: string[] = [];
  if (wrap) {
    let cur = '';
    for (const word of text.split(' ')) {
      const t = cur ? cur + ' ' + word : word;
      if (g.measureText(t).width > wrap && cur) {
        lines.push(cur);
        cur = word;
      } else cur = t;
    }
    if (cur) lines.push(cur);
  } else lines.push(text);
  const lh = size * 1.2;
  const show = lines.slice(0, 4);
  show.forEach((ln, i) => g.fillText(ln, w / 2, h / 2 + (i - (show.length - 1) / 2) * lh));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ——— Жүзіп жүретін бөлшектер (ұшқын, қар) — қозғалыс толық шейдерде ———
export const driftVertex = /* glsl */ `
  uniform float uTime; uniform float uSize; uniform float uSpeed; uniform float uHeight; uniform float uPR;
  attribute float aSeed;
  varying float vA; varying float vSeed;
  void main() {
    vec3 p = position;
    float y = mod(p.y + uTime * uSpeed * (0.6 + aSeed * 0.8), uHeight);
    p.y = y;
    p.x += sin(uTime * 0.7 + aSeed * 20.0) * 0.35;
    p.z += cos(uTime * 0.5 + aSeed * 13.0) * 0.35;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPR * (0.5 + aSeed) * (30.0 / -mv.z);
    vA = smoothstep(0.0, 0.12 * uHeight, y) * (1.0 - smoothstep(0.65 * uHeight, uHeight, y));
    vSeed = aSeed;
  }`;
export const driftFragment = /* glsl */ `
  uniform vec3 uColor; uniform vec3 uColor2; uniform float uOpacity;
  varying float vA; varying float vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(mix(uColor, uColor2, vSeed) * 1.6, a * vA * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
