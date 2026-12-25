// «Өмірі»: жол бойындағы бес балбал тас. Камера жақындағанда тасқа қашалған әріп жанады.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../lib/store';
import { glowTexture, groundHeight, STONES, textTexture } from './shared';
import { fbm, surface } from './materials';

const runes = ['Ө', 'Ш', 'А', 'М', 'Е']; // бөлім атауларының бас әріптері

// жарты ені биіктік бойынша: етек, иық, мойын, бас
const profile = new THREE.SplineCurve(
  [[0.45, -0.1], [0.45, 0.3], [0.42, 0.9], [0.44, 1.28], [0.4, 1.42], [0.25, 1.53], [0.22, 1.59], [0.28, 1.7], [0.3, 1.88], [0.25, 2.07], [0.13, 2.18], [0, 2.21]].map(([x, y]) => new THREE.Vector2(x, y)),
);
/** (x,y) нүктесінен кесіндіге дейінгі жұмсақ бедер */
const seg = (x: number, y: number, ax: number, ay: number, bx: number, by: number, w: number) => {
  const dx = bx - ax, dy = by - ay;
  const t = THREE.MathUtils.clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  const d = Math.hypot(x - ax - dx * t, y - ay - dy * t) / w;
  return Math.exp(-d * d * d * d);
};
/** Дәстүрлі балбал: Т-тәрізді қас-мұрын, мұрт, кеуде тұсында тостаған ұстаған қол */
function relief(x: number, y: number) {
  const X = Math.abs(x);
  return (
    0.05 * seg(X, y, 0.03, 1.945, 0.17, 1.965, 0.03) +
    0.085 * seg(x, y, 0, 1.94, 0, 1.8, 0.036) +
    0.03 * seg(x, y, -0.02, 1.79, 0.02, 1.79, 0.045) -
    0.045 * seg(X, y, 0.09, 1.89, 0.13, 1.888, 0.036) +
    0.034 * seg(X, y, 0.095, 1.888, 0.122, 1.888, 0.017) +
    0.042 * seg(X, y, 0.03, 1.745, 0.14, 1.715, 0.02) -
    0.03 * seg(X, y, 0, 1.695, 0.05, 1.695, 0.014) +
    0.02 * seg(X, y, 0, 1.65, 0.05, 1.65, 0.03) +
    0.045 * seg(X, y, 0.37, 1.3, 0.35, 1.0, 0.065) +
    0.055 * seg(X, y, 0.33, 0.98, 0.08, 1.0, 0.05) +
    0.075 * seg(X, y, 0, 1.04, 0.035, 1.12, 0.055) -
    0.02 * seg(X, y, 0, 0.8, 0.5, 0.8, 0.022)
  );
}

function balbalGeometry(seed: number) {
  const na = world.mobile ? 72 : 144, nt = world.mobile ? 100 : 200;
  const g = new THREE.PlaneGeometry(1, 1, na, nt);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  const col = new Float32Array(p.count * 3);
  const v = new THREE.Vector2(), c = new THREE.Color(), lichen = new THREE.Color('#b79a4e'), base = new THREE.Color('#ffffff');
  for (let i = 0; i < p.count; i++) {
    const a = (uv.getX(i) - 0.5) * Math.PI * 2; // алды — a = 0, тігісі артында
    profile.getPointAt(uv.getY(i), v);
    uv.setY(i, v.y * 0.42);
    const s = Math.sin(a), k = Math.cos(a);
    // көлденең қимасы — бұрыштары дөңгеленген төртбұрыш
    const n = Math.pow(Math.abs(s) ** 2.8 + Math.abs(k) ** 2.8, -1 / 2.8);
    const w = Math.max(0, v.x);
    let x = s * n * w, z = k * n * w * 0.74;
    const chip = (fbm(s * 2 + seed * 9 + 20, v.y * 2.4 + k * 2 + 20, 5) - 0.5) * 0.11 * Math.min(1, w * 5);
    x += s * chip;
    z += k * chip;
    const f = k > 0 ? relief(x, v.y) * THREE.MathUtils.smoothstep(k, 0, 0.35) : 0;
    p.setXYZ(i, x + Math.sin(v.y * 1.7 + seed) * 0.02, v.y, z + f * 1.25);
    const moss = THREE.MathUtils.smoothstep(fbm(s * 1.7 + seed * 5 + 40, v.y * 1.8 + k + 40, 5), 0.58, 0.72) * 0.35;
    c.copy(base).lerp(lichen, moss).multiplyScalar(THREE.MathUtils.clamp(0.82 + chip * 3 + f * 5, 0.35, 1.15) * THREE.MathUtils.lerp(0.55, 1, THREE.MathUtils.smoothstep(v.y, 0, 0.35)));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function Balbal({ index, mat }: { index: number; mat: THREE.Material }) {
  const p = STONES[index];
  const y = groundHeight(p.x, p.z);
  const rune = useRef<THREE.MeshBasicMaterial>(null!);
  const halo = useRef<THREE.SpriteMaterial>(null!);
  const geo = useMemo(() => balbalGeometry(index + 1), [index]);
  const glow = useMemo(() => glowTexture('rgba(232,176,75,0.9)', 'rgba(232,176,75,0)'), []);
  const runeTex = useMemo(() => textTexture(runes[index], { size: 170, color: '#E8B04B' }), [index]);
  const face = Math.atan2(-p.x, 6); // тас жолға қарайды

  useFrame(({ camera }) => {
    const d = Math.abs(camera.position.z - p.z - 6.5) + Math.abs(camera.position.x - p.x) * 0.3;
    const on = THREE.MathUtils.clamp(1 - (d - 2) / 9, 0, 1);
    rune.current.opacity = 0.12 + on * 0.88;
    halo.current.opacity = on * 0.22;
  });

  return (
    <group position={[p.x, y, p.z]} rotation={[0, face, (index % 2 ? -1 : 1) * 0.035]}>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <mesh position={[0, 0.5, 0.385]}>
        <planeGeometry args={[0.44, 0.44]} />
        <meshBasicMaterial ref={rune} map={runeTex} color={[1.7, 1.5, 1.2]} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-4} />
      </mesh>
      <sprite position={[0, 0.5, 0.5]} scale={[1.8, 1.8, 1]}>
        <spriteMaterial ref={halo} map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} />
      </sprite>
    </group>
  );
}

export function LifeScene() {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b3b0aa', vertexColors: true, ...surface('stone', 2, 2), normalScale: new THREE.Vector2(0.7, 0.7) }), []);
  const light = useRef<THREE.PointLight>(null!);
  // бір жылы шам жақын тасқа ілесіп жүреді
  useFrame(({ camera }) => {
    const near = STONES.reduce((a, b) => (Math.abs(camera.position.z - 6.5 - b.z) < Math.abs(camera.position.z - 6.5 - a.z) ? b : a));
    light.current.position.set(near.x - 2.1, groundHeight(near.x, near.z) + 1.9, near.z + 2.1);
    light.current.intensity = world.s > 0.4 && world.s < 2 ? 11 * THREE.MathUtils.clamp(1.6 - Math.abs(camera.position.z - 6.5 - near.z) / 5, 0, 1) : 0;
  });
  return (
    <group>
      {STONES.map((_, i) => (
        <Balbal key={i} index={i} mat={mat} />
      ))}
      <pointLight ref={light} color="#ffc890" intensity={0} distance={7} decay={1.7} />
    </group>
  );
}
