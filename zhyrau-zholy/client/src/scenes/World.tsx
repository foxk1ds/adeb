// Бүкіл сайтқа бір ғана <Canvas>. Қойынды жасырын болса — сызу тоқтайды.
import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { world } from '../lib/store';
import { CameraRig } from './CameraRig';
import { SkyScene } from './SkyScene';
import { TerrainScene } from './TerrainScene';
import { HeroScene } from './HeroScene';
import { LifeScene } from './LifeScene';
import { ShanyrakScene } from './ShanyrakScene';
import { LadderScene } from './LadderScene';
import { LanternScene } from './LanternScene';
import { MountainScene } from './MountainScene';
import { Fireworks } from './Fireworks';
import { GrassScene } from './GrassScene';
import { Effects } from './Effects';

export default function World() {
  const [hidden, setHidden] = useState(document.hidden);
  const [dpr, setDpr] = useState(Math.min(2, devicePixelRatio));

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    const onMove = (e: PointerEvent) => {
      world.mouse.x = (e.clientX / innerWidth) * 2 - 1;
      world.mouse.y = -((e.clientY / innerHeight) * 2 - 1);
    };
    addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <Canvas
      className="world"
      dpr={dpr}
      shadows="percentage"
      frameloop={hidden ? 'never' : 'always'}
      camera={{ fov: 50, near: 0.1, far: 1200, position: [0.6, 2.1, 9.5] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(1, d - 0.35))} />
      <CameraRig />
      <SkyScene />
      <TerrainScene />
      <GrassScene />
      <HeroScene />
      <LifeScene />
      <ShanyrakScene />
      <LadderScene fontsReady />
      <LanternScene />
      <MountainScene />
      <Fireworks />
      {!world.mobile && <Effects />}
    </Canvas>
  );
}
