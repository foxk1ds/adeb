// «Тілек»: он бір нөмірлі шам-фонарь (басу — raycaster) және оқушылардың тілек-фонарьлары.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useCursor } from '@react-three/drei';
import * as THREE from 'three';
import { openTilek } from '../lib/actions';
import { useUi, world, type Wish } from '../lib/store';
import { C, glowTexture, lanternPos, LANTERNS, textTexture } from './shared';
import { paperTexture, surface } from './materials';

/** Қағаз аспан-шам: ортақ пішін мен материал бөлшектері */
function makeParts() {
  const body = new THREE.LatheGeometry(
    new THREE.SplineCurve([[0.235, -0.42], [0.3, -0.25], [0.375, 0.02], [0.37, 0.22], [0.27, 0.38], [0.1, 0.45], [0.001, 0.46]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(24),
    48,
  );
  return {
    body,
    paper: paperTexture(),
    hoop: new THREE.TorusGeometry(0.237, 0.016, 10, 48),
    wood: new THREE.MeshStandardMaterial({ color: '#7a4a28', ...surface('wood', 1, 2, true) }),
    cord: new THREE.MeshStandardMaterial({ color: '#b8402a', roughness: 0.9 }),
  };
}
type Parts = ReturnType<typeof makeParts>;

function Frame({ parts }: { parts: Parts }) {
  return (
    <>
      <mesh geometry={parts.hoop} material={parts.wood} position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh material={parts.wood} position={[0, -0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.007, 0.007, 0.47, 6]} />
      </mesh>
      {/* білте оты */}
      <mesh position={[0, -0.35, 0]} scale={[0.6, 1.3, 0.6]}>
        <sphereGeometry args={[0.055, 16, 12]} />
        <meshBasicMaterial color={[4, 2.4, 1]} />
      </mesh>
      {/* шашақ */}
      <mesh material={parts.cord} position={[0, -0.56, 0]}>
        <cylinderGeometry args={[0.006, 0.026, 0.26, 8]} />
      </mesh>
    </>
  );
}

const closedColor = new THREE.Color('#D9622B');
const openColor = new THREE.Color('#F7D58A');

function Lantern({ i, glow, parts }: { i: number; glow: THREE.Texture; parts: Parts }) {
  const group = useRef<THREE.Group>(null!);
  const body = useRef<THREE.MeshStandardMaterial>(null!);
  const [hover, setHover] = useState(false);
  const opened = useUi((s) => s.opened.includes(i));
  const selected = useUi((s) => s.selected === i);
  useCursor(hover);
  const base = useMemo(() => lanternPos(i), [i]);
  const num = useMemo(() => textTexture(String(i + 1), { size: 140, color: '#2a1408' }), [i]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const bob = world.reduced ? 0 : Math.sin(t * 0.8 + i * 1.3) * 0.18;
    group.current.position.set(base.x, base.y + bob, base.z);
    const target = opened ? openColor : closedColor;
    body.current.emissive.lerp(target, 0.08);
    const pulse = selected ? 1.9 + Math.sin(t * 4) * 0.25 : hover ? 1.8 : 1.25;
    body.current.emissiveIntensity = THREE.MathUtils.lerp(body.current.emissiveIntensity, pulse, 0.1);
    const s = THREE.MathUtils.lerp(group.current.scale.x, hover || selected ? 1.15 : 1, 0.15);
    group.current.scale.setScalar(s);
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    openTilek(i);
  };

  return (
    <group
      ref={group}
      onClick={click}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
    >
      <mesh geometry={parts.body}>
        <meshStandardMaterial ref={body} color="#6b4a34" emissive={closedColor} emissiveMap={parts.paper} emissiveIntensity={1.05} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <Frame parts={parts} />
      <mesh position={[0, 0.02, 0.395]}>
        <planeGeometry args={[0.42, 0.42]} />
        <meshBasicMaterial map={num} transparent depthWrite={false} />
      </mesh>
      <sprite scale={[2, 2, 1]}>
        <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.2} />
      </sprite>
      {/* басуды жеңілдететін көрінбейтін аймақ */}
      <mesh visible={false}>
        <sphereGeometry args={[0.65, 8, 8]} />
      </mesh>
    </group>
  );
}

type Sky = { wish: Wish; tex: THREE.Texture; seed: number; born: number };

function WishLanterns({ glow, parts }: { glow: THREE.Texture; parts: Parts }) {
  const wishes = useUi((s) => s.wishes);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const items = useRef<Sky[]>([]);
  const [, force] = useState(0);

  useEffect(() => {
    const known = new Map(items.current.map((x) => [x.wish.id, x]));
    const next: Sky[] = wishes.slice(-(world.mobile ? 20 : 40)).map((w) => {
      const old = known.get(w.id);
      if (old) return old;
      return {
        wish: w,
        tex: textTexture(w.text, { w: 512, h: 256, size: 40, color: '#F4EBD9', font: 'Literata', wrap: 470 }),
        seed: Math.random(),
        born: w.fresh ? performance.now() / 1000 : -999,
      };
    });
    items.current.filter((x) => !next.includes(x)).forEach((x) => x.tex.dispose());
    items.current = next;
    force((n) => n + 1);
  }, [wishes]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const now = performance.now() / 1000;
    items.current.forEach((it, k) => {
      const g = refs.current[k];
      if (!g) return;
      const a = it.seed * Math.PI * 2 + t * 0.03;
      const rest = new THREE.Vector3(LANTERNS.x + Math.cos(a) * (9 + it.seed * 8), 9 + it.seed * 9 + Math.sin(t * 0.4 + k) * 0.4, LANTERNS.z - 6 - Math.sin(a) * 6);
      const age = now - it.born;
      if (age < 7) {
        // жаңа тілек: төменнен көкке көтеріледі, мәтіні жақсы көрінеді
        const e = 1 - Math.pow(1 - Math.min(1, age / 7), 3);
        g.position.set(LANTERNS.x + 0.8, 1.5, LANTERNS.z + 8).lerp(rest, e);
        g.position.y += Math.sin(e * Math.PI) * 2;
        g.scale.setScalar(1.6 - e * 0.8);
      } else {
        g.position.copy(rest);
        g.scale.setScalar(0.8);
      }
    });
  });

  return (
    <>
      {items.current.map((it, k) => (
        <group key={it.wish.id} ref={(g) => void (refs.current[k] = g)}>
          <group scale={0.72}>
            <mesh geometry={parts.body}>
              <meshStandardMaterial color="#6b4a34" emissive={C.gold} emissiveMap={parts.paper} emissiveIntensity={1.5} side={THREE.DoubleSide} />
            </mesh>
            <Frame parts={parts} />
          </group>
          <sprite scale={[1.6, 1.6, 1]}>
            <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.2} />
          </sprite>
          <sprite position={[0, -0.85, 0]} scale={[2.6, 1.3, 1]}>
            <spriteMaterial map={it.tex} transparent depthWrite={false} />
          </sprite>
        </group>
      ))}
    </>
  );
}

export function LanternScene() {
  const glow = useMemo(() => glowTexture('rgba(255,190,110,0.9)', 'rgba(217,98,43,0)'), []);
  const parts = useMemo(makeParts, []);
  return (
    <group>
      {Array.from({ length: 11 }, (_, i) => (
        <Lantern key={i} i={i} glow={glow} parts={parts} />
      ))}
      {/* он бір шамның ортақ жарығы — жерге үш жерден түседі */}
      {(world.mobile ? [0] : [-4.4, 0, 4.4]).map((x) => (
        <pointLight key={x} position={[LANTERNS.x + x, 3.6, LANTERNS.z + 0.4]} color="#ff9a4d" intensity={11} distance={13} />
      ))}
      <WishLanterns glow={glow} parts={parts} />
    </group>
  );
}
