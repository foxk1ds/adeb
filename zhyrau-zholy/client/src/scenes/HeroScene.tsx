// Басты бет: киіз үй (ашық есігінен жылы жарық), қазан асылған алау, домбыра, көкке ұшқан ұшқындар.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { FIRE, glowTexture, groundHeight, YURT } from './shared';
import { bandTexture, fbm, noise, surface } from './materials';
import { DriftPoints } from './DriftPoints';
import { world } from '../lib/store';

const WALL = 1.5, R = 2.4;
const UYQ = 48; // уық саны: киіз олардың арасында сәл салбырайды

const roofLine = new THREE.CatmullRomCurve3(
  [[2.5, 1.36], [2.44, 1.56], [2.18, 1.92], [1.66, 2.34], [1.1, 2.66], [0.62, 2.86], [0.44, 2.9]].map(([r, y]) => new THREE.Vector3(r, y, 0)),
);
function roofPoint(a: number, t: number, lift = 0) {
  const p = roofLine.getPoint(t);
  const sag = Math.abs(Math.sin((a * UYQ) / 2)) * 0.022 * Math.sin(Math.PI * Math.min(1, t * 1.2));
  const r = p.x + sag + (fbm(a * 3 + 30, t * 4 + 10, 3) - 0.5) * 0.07 * (1 - t * 0.7) + lift;
  return new THREE.Vector3(Math.sin(a) * r, p.y + (t < 0.05 ? (noise(a * 9 + 40, 2) - 0.5) * 0.07 : 0) + lift * 0.6, Math.cos(a) * r);
}
const wallPoint = (a: number, t: number, lift = 0) => {
  const r = R + 0.05 * (1 - t) + Math.sin(a * 26 + noise(a * 5 + 20, t * 2) * 7) * 0.01 + (fbm(a * 4 + 70, t * 2, 3) - 0.5) * 0.06 + lift;
  return new THREE.Vector3(Math.sin(a) * r, t * WALL, Math.cos(a) * r);
};

/** Параметрлік айналмалы бет */
function shell(point: (a: number, t: number) => THREE.Vector3, na: number, nt: number) {
  const g = new THREE.PlaneGeometry(1, 1, na, nt);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const v = point(uv.getX(i) * Math.PI * 2, uv.getY(i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const rope = (pts: THREE.Vector3[], r = 0.014) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, r, 6);

function Yurt() {
  const y = groundHeight(YURT.x, YURT.z) - 0.03;
  const q = world.mobile ? 0.5 : 1;
  const m = useMemo(() => {
    const felt = new THREE.MeshStandardMaterial({ color: '#e9dcc0', ...surface('felt', 9, 2), normalScale: new THREE.Vector2(0.8, 0.8), side: THREE.DoubleSide });
    const wall = new THREE.MeshStandardMaterial({ color: '#dccba8', ...surface('felt', 9, 1.2), normalScale: new THREE.Vector2(0.9, 0.9), side: THREE.DoubleSide });
    const band = new THREE.MeshStandardMaterial({ map: bandTexture(34), normalMap: surface('felt', 40, 1).normalMap, roughness: 0.95, side: THREE.DoubleSide });
    const cord = new THREE.MeshStandardMaterial({ color: '#8a6a45', roughness: 1 });
    const wood = new THREE.MeshStandardMaterial({ color: '#a2663a', ...surface('wood', 1, 1) });
    const leaf = new THREE.MeshStandardMaterial({ map: bandTexture(1, '#7a3218', '#e0b767'), normalMap: surface('wood').normalMap, roughness: 0.7 });
    return { felt, wall, band, cord, wood, leaf };
  }, []);
  const g = useMemo(() => {
    const ropes: THREE.BufferGeometry[] = [];
    const ring = (f: (a: number) => THREE.Vector3) => Array.from({ length: 73 }, (_, i) => f((i / 72) * Math.PI * 2));
    ropes.push(rope(ring((a) => wallPoint(a, 0.3, 0.03))), rope(ring((a) => wallPoint(a, 0.56, 0.03))));
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2, dir = k % 2 ? 1 : -1;
      ropes.push(rope(Array.from({ length: 12 }, (_, i) => roofPoint(a + dir * 0.45 * (1 - i / 11), i / 11, 0.016)), 0.011));
    }
    return {
      wall: shell((a, t) => wallPoint(a, t), 200 * q, 14),
      band: shell((a, t) => wallPoint(a, 0.66 + t * 0.25, 0.02), 200 * q, 3),
      roof: shell(roofPoint, 288 * q, 40 * q),
      hem: shell((a, t) => roofPoint(a, t * 0.075, 0.012), 200 * q, 2),
      // түндік: шаңырақтың жартысын жапқан киіз
      cap: shell((a, t) => {
        const r = 0.6 * (1 - t) + 0.02, open = Math.max(0, Math.cos(a - 0.4)) * 0.12;
        return new THREE.Vector3(Math.sin(a) * r, 2.87 + open * (1 - t) + Math.sin((t * Math.PI) / 2) * 0.24 + (noise(a * 4 + 10, t * 3) - 0.5) * 0.03, Math.cos(a) * r);
      }, 64, 10),
      ropes,
    };
  }, [q]);
  const inside = useMemo(() => glowTexture('rgba(255,196,120,1)', 'rgba(150,62,20,1)'), []);
  const doorAngle = -0.42; // есік камераға қарай
  return (
    <group position={[YURT.x, y, YURT.z]}>
      <mesh geometry={g.wall} material={m.wall} castShadow receiveShadow />
      <mesh geometry={g.band} material={m.band} receiveShadow />
      <mesh geometry={g.roof} material={m.felt} castShadow receiveShadow />
      <mesh geometry={g.hem} material={m.band} />
      <mesh geometry={g.cap} material={m.felt} castShadow />
      {g.ropes.map((r, i) => (
        <mesh key={i} geometry={r} material={m.cord} />
      ))}
      {/* есік: маңдайша, екі босаға, ашық сол жақ жармасы */}
      <group rotation={[0, doorAngle, 0]}>
        <group position={[0, 0, R + 0.06]}>
          <mesh position={[0, 0.66, 0.02]}>
            <planeGeometry args={[0.92, 1.26]} />
            <meshBasicMaterial map={inside} color={[1.5, 1.05, 0.7]} />
          </mesh>
          {[-0.52, 0.52].map((x) => (
            <RoundedBox key={x} args={[0.12, 1.42, 0.24]} radius={0.02} position={[x, 0.71, 0.06]} material={m.wood} castShadow />
          ))}
          <RoundedBox args={[1.24, 0.14, 0.28]} radius={0.025} position={[0, 1.4, 0.06]} material={m.wood} castShadow />
          <RoundedBox args={[1.1, 0.09, 0.3]} radius={0.02} position={[0, 0.045, 0.08]} material={m.wood} />
          <group position={[0.46, 0.7, 0.12]} rotation={[0, 0.16, 0]}>
            <RoundedBox args={[0.45, 1.22, 0.045]} radius={0.012} position={[-0.23, 0, 0]} material={m.leaf} castShadow />
          </group>
          <group position={[-0.46, 0.7, 0.14]} rotation={[0, -1.75, 0]}>
            <RoundedBox args={[0.45, 1.22, 0.045]} radius={0.012} position={[0.23, 0, 0]} material={m.leaf} castShadow />
          </group>
          <pointLight position={[-0.1, 0.8, 0.75]} color="#ff9d4d" intensity={5} distance={7} decay={1.8} />
        </group>
      </group>
      <Dombyra wood={m.wood} />
    </group>
  );
}

/** Киіз үйге сүйеулі домбыра */
function Dombyra({ wood }: { wood: THREE.Material }) {
  const a = -1.02;
  return (
    <group position={[Math.sin(a) * (R + 0.32), 0.27, Math.cos(a) * (R + 0.32)]} rotation={[0, a, 0]}>
      <group rotation={[-0.2, 0, 0.12]}>
        <mesh material={wood} scale={[0.19, 0.27, 0.1]} castShadow>
          <sphereGeometry args={[1, 32, 24]} />
        </mesh>
        <mesh position={[0, 0, 0.085]} scale={[0.15, 0.22, 0.03]}>
          <sphereGeometry args={[1, 32, 16]} />
          <meshStandardMaterial color="#d9a866" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.02, 0.116]}>
          <circleGeometry args={[0.022, 20]} />
          <meshBasicMaterial color="#1a0d05" />
        </mesh>
        <RoundedBox args={[0.042, 0.82, 0.035]} radius={0.01} position={[0, 0.64, 0.06]} material={wood} castShadow />
        <RoundedBox args={[0.06, 0.16, 0.03]} radius={0.01} position={[0, 1.1, 0.045]} material={wood} castShadow />
        {[-0.009, 0.009].map((x) => (
          <mesh key={x} position={[x, 0.46, 0.125]} rotation={[-0.045, 0, 0]}>
            <cylinderGeometry args={[0.0018, 0.0018, 1.2, 4]} />
            <meshStandardMaterial color="#f0e6cf" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const flameVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // тек тік осьпен камераға бұрылады
    vec4 c = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0);
    c.x += position.x;
    gl_Position = projectionMatrix * c;
  }`;
const flameFragment = /* glsl */ `
  uniform float uTime; varying vec2 vUv;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p) { return n(p) * 0.55 + n(p * 2.1) * 0.28 + n(p * 4.3) * 0.17; }
  void main() {
    vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y);
    p.x += (fb(vec2(p.x * 1.6, p.y * 2.2 - uTime * 1.9)) - 0.5) * 1.1 * p.y;
    float tongues = fb(vec2(p.x * 3.4, p.y * 2.0 - uTime * 2.6));
    float w = 0.62 * pow(1.0 - p.y, 0.7) * smoothstep(-0.05, 0.14, p.y);
    float body = 1.0 - smoothstep(0.0, w + 0.001, abs(p.x));
    float f = body * 1.7 - p.y * 0.85 + (tongues - 0.5) * 1.5;
    float a = smoothstep(0.12, 0.5, f) * smoothstep(0.0, 0.06, vUv.y) * step(0.001, body);
    vec3 col = mix(vec3(1.3, 0.16, 0.02), vec3(2.6, 0.95, 0.16), smoothstep(0.2, 0.75, f));
    col = mix(col, vec3(3.2, 2.3, 1.0), smoothstep(0.75, 1.35, f));
    gl_FragColor = vec4(col, a * 0.92);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Екі нүкте арасындағы сырық */
function Rod({ from, to, r, material }: { from: THREE.Vector3; to: THREE.Vector3; r: [number, number]; material: THREE.Material }) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return (
    <mesh material={material} position={from.clone().lerp(to, 0.5)} quaternion={q} castShadow>
      <cylinderGeometry args={[r[0], r[1], from.distanceTo(to), 10]} />
    </mesh>
  );
}

function Fire() {
  const light = useRef<THREE.PointLight>(null!);
  const glow = useMemo(() => glowTexture('rgba(255,140,60,0.8)', 'rgba(217,98,43,0)'), []);
  const flame = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: flameVertex, fragmentShader: flameFragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 } } }),
    [],
  );
  const m = useMemo(
    () => ({
      bark: new THREE.MeshStandardMaterial({ color: '#5a3d28', ...surface('wood', 2, 1), normalScale: new THREE.Vector2(2, 2), emissive: '#ff4a10', emissiveIntensity: 0.12 }),
      stone: new THREE.MeshStandardMaterial({ color: '#8b857c', ...surface('stone', 1, 1) }),
      iron: new THREE.MeshStandardMaterial({ color: '#2a2826', roughness: 0.62, metalness: 0.75, normalMap: surface('stone', 2, 1).normalMap, normalScale: new THREE.Vector2(0.35, 0.35), side: THREE.DoubleSide }),
      pole: new THREE.MeshStandardMaterial({ color: '#6d4a2e', ...surface('wood', 1, 2) }),
    }),
    [],
  );
  const rocks = useMemo(
    () =>
      Array.from({ length: 11 }, (_, k) => {
        const g = new THREE.IcosahedronGeometry(1, 4);
        const p = g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const s = 0.72 + 0.5 * fbm(x * 1.3 + z * 0.6 + k * 5 + 20, y * 1.4 - z * 0.7 + 20, 3);
          p.setXYZ(i, x * s, y * s, z * s);
        }
        g.computeVertexNormals();
        const a = (k / 11) * Math.PI * 2, r = 0.55 + (k % 3) * 0.03, s = 0.13 + ((k * 7) % 5) * 0.012;
        return { g, p: [Math.cos(a) * r, 0.05, Math.sin(a) * r] as const, r: [k, k * 2, k * 3] as const, s: [s * 1.2, s * 0.85, s] as const };
      }),
    [],
  );
  const pot = useMemo(
    () => new THREE.LatheGeometry([[0, 0], [0.12, 0.012], [0.22, 0.07], [0.275, 0.17], [0.28, 0.24], [0.31, 0.262], [0.3, 0.275], [0.265, 0.25], [0.25, 0.17], [0, 0.12]].map(([r, h]) => new THREE.Vector2(r, h)), 48),
    [],
  );
  const y = groundHeight(FIRE.x, FIRE.z);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const f = world.reduced ? 1 : 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.06;
    light.current.intensity = 15 * f;
    if (!world.reduced) flame.uniforms.uTime.value += dt;
  });
  const top = 1.62;
  return (
    <group position={[FIRE.x, y, FIRE.z]}>
      {rocks.map((r, i) => (
        <mesh key={i} geometry={r.g} material={m.stone} position={r.p} rotation={r.r} scale={r.s} castShadow receiveShadow />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} material={m.bark} position={[Math.cos(i * 1.05) * 0.16, 0.13, Math.sin(i * 1.05) * 0.16]} rotation={[0, -i * 1.05, 1.05]}>
          <cylinderGeometry args={[0.04, 0.052, 0.62, 12]} />
        </mesh>
      ))}
      {/* шоқ */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.36, 24]} />
        <meshStandardMaterial color="#1a0d08" emissive="#ff4a12" emissiveIntensity={1.6} emissiveMap={m.stone.map} />
      </mesh>
      <mesh material={flame} position={[0, 0.5, 0]} frustumCulled={false}>
        <planeGeometry args={[0.92, 0.98]} />
      </mesh>
      {/* мосы мен қазан */}
      {[0.5, 2.6, 4.7].map((a) => {
        const foot = new THREE.Vector3(Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78), head = new THREE.Vector3(-Math.cos(a) * 0.07, top, -Math.sin(a) * 0.07);
        return <Rod key={a} from={foot} to={head} r={[0.018, 0.026]} material={m.pole} />;
      })}
      <mesh geometry={pot} material={m.iron} position={[0, 0.84, 0]} castShadow />
      {/* қазан ілгегі */}
      {[0, 2.1, 4.2].map((a) => (
        <Rod key={a} from={new THREE.Vector3(Math.cos(a) * 0.29, 1.1, Math.sin(a) * 0.29)} to={new THREE.Vector3(0, top - 0.06, 0)} r={[0.005, 0.005]} material={m.iron} />
      ))}
      <sprite position={[0, 0.5, 0]} scale={[2.6, 2.6, 1]}>
        <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.3} />
      </sprite>
      {/* көлеңке картасы бір рет салынады: заттар қозғалмайды */}
      <pointLight
        ref={light}
        position={[0, 0.62, 0]}
        color="#ff7a35"
        intensity={15}
        distance={16}
        decay={1.6}
        castShadow={!world.mobile}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.004}
        shadow-radius={3}
        shadow-camera-near={0.3}
        shadow-camera-far={14}
        onUpdate={(l) => {
          l.shadow.autoUpdate = false;
          l.shadow.needsUpdate = true;
        }}
      />
      <DriftPoints count={150} area={[0.5, 8, 0.5]} position={[0, 0.5, 0]} speed={1.2} size={0.9} color="#ffb347" color2="#ff6a20" />
    </group>
  );
}

export function HeroScene() {
  return (
    <group>
      <Yurt />
      <Fire />
    </group>
  );
}
