// «Ай, Абылай, Абылай»: көкке өрлеген жарық баспалдақ. Әр саты — толғаудағы жас.
// Алтын (Абылайдың жолы, 11–50) суық көкке (адам ғұмыры туралы толғаныс, 60–95) ауысады.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { abylai } from '../data/poems';
import { world } from '../lib/store';
import { C, glowTexture, LADDER_STEPS, stepPos, textTexture } from './shared';
import { surface } from './materials';

const ages = abylai.slice(1).map((a) => a.age);
const stepColor = (k: number) => {
  const t = k < 8 ? (k / 7) * 0.25 : 0.55 + ((k - 8) / 6) * 0.45;
  return new THREE.Color().lerpColors(C.gold, C.cold, t);
};

export function LadderScene({ fontsReady }: { fontsReady: boolean }) {
  const mats = useRef<THREE.MeshStandardMaterial[]>([]);
  const labels = useRef<THREE.SpriteMaterial[]>([]);
  const orb = useRef<THREE.Group>(null!);
  const ball = useRef<THREE.Group>(null!);
  const orbLight = useRef<THREE.PointLight>(null!);
  const glow = useMemo(() => glowTexture('rgba(255,240,210,1)', 'rgba(232,176,75,0)'), []);
  const steps = useMemo(() => Array.from({ length: LADDER_STEPS }, (_, k) => ({ p: stepPos(k), c: stepColor(k), a: k * 0.62 + 0.9 })), []);
  const tex = useMemo(() => (fontsReady ? ages.map((a) => textTexture(String(a), { size: 150, color: '#F4EBD9' })) : []), [fontsReady]);
  const slab = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8f8b88', ...surface('stone', 0.8, 0.8) }), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const lvl = world.local[3] * 16 - 1; // -1: толғау басы, 0..14: саты
    steps.forEach((s, k) => {
      const on = THREE.MathUtils.clamp(lvl - k + 1, 0, 1);
      const m = mats.current[k];
      if (m) {
        m.emissiveIntensity = 0.12 + on * 1.1 + (Math.round(lvl) === k ? 1.2 : 0);
      }
      const l = labels.current[k];
      if (l) l.opacity = 0.25 + on * 0.75;
    });
    const target = stepPos(THREE.MathUtils.clamp(lvl, 0, LADDER_STEPS - 1), tmp);
    orb.current.position.lerp(target.setY(target.y + 0.7), 1 - Math.exp(-dt * 5));
    const k = THREE.MathUtils.clamp(Math.round(lvl), 0, LADDER_STEPS - 1);
    orbLight.current.color.copy(steps[k].c);
    const on = world.s > 2.3 && world.s < 4.2;
    ball.current.visible = on;
    // жарық visible арқылы сөндірілмейді: шам саны өзгерсе, three.js барлық шейдерді қайта жинайды
    orbLight.current.intensity = on ? 14 : 0;
  });

  return (
    <group>
      {steps.map((s, k) => (
        <group key={k} position={s.p} rotation={[0, -s.a, 0]}>
          <RoundedBox args={[2.1, 0.24, 1.0]} radius={0.045} smoothness={4} material={slab} castShadow receiveShadow />
          {/* тас жиегіндегі жарық жолақ */}
          <mesh position={[0, -0.02, 0]}>
            <boxGeometry args={[2.125, 0.045, 1.025]} />
            <meshStandardMaterial
              ref={(m) => {
                if (m) mats.current[k] = m;
              }}
              color="#1d2448"
              emissive={s.c}
              emissiveIntensity={0.12}
              roughness={0.4}
            />
          </mesh>
          {tex[k] && (
            <sprite position={[0, 0.75, 0]} scale={[0.9, 0.9, 1]}>
              <spriteMaterial
                ref={(m) => {
                  if (m) labels.current[k] = m;
                }}
                map={tex[k]}
                transparent
                depthWrite={false}
              />
            </sprite>
          )}
        </group>
      ))}
      <group ref={orb}>
        <group ref={ball}>
        <mesh>
          <sphereGeometry args={[0.09, 24, 16]} />
          <meshBasicMaterial color={[4, 3.4, 2.4]} />
        </mesh>
        <sprite scale={[1.7, 1.7, 1]}>
          <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.55} />
        </sprite>
        </group>
        <pointLight ref={orbLight} intensity={0} distance={11} />
      </group>
    </group>
  );
}
