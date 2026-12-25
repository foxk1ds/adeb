// Дала шөбі: жол бойындағы боз-бетеге. Тек камера маңындағы бөліктері салынады, жел шейдерде.
import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../lib/store';
import { FIRE, groundHeight, STONES, YURT } from './shared';
import { noise } from './materials';

const CHUNK = 14, FROM = 12, CHUNKS = 15;

function tuft() {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  for (let b = 0; b < 6; b++) {
    const a = b * 1.05 + Math.sin(b * 5) * 0.4, h = 0.2 + ((b * 37) % 10) * 0.02, lean = 0.05 + ((b * 13) % 7) * 0.016;
    const dx = Math.cos(a), dz = Math.sin(a), w = 0.007;
    const base = pos.length / 3;
    for (const [t, k] of [[0, 1], [0.55, 0.75], [1, 0]]) {
      const ox = dx * (0.03 + lean * t * t), oz = dz * (0.03 + lean * t * t);
      for (const s of k ? [-1, 1] : [0]) {
        pos.push(ox - dz * w * k * s, h * t, oz + dx * w * k * s);
        nor.push(dx * 0.35, 0.9, dz * 0.35);
        const c = 0.3 + t * 0.7;
        col.push(c, c, c);
      }
    }
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

export function GrassScene() {
  const time = useMemo(() => ({ value: 0 }), []);
  const chunks = useMemo(() => {
    const geo = tuft();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec3 root = instanceMatrix[3].xyz;
         float wind = sin(uTime * 1.3 + root.x * 0.5 + root.z * 0.35) + 0.5 * sin(uTime * 2.9 + root.x * 1.7);
         transformed.xz += vec2(0.05, 0.03) * wind * position.y * position.y * 9.0;
         transformed *= 1.0 - smoothstep(34.0, 48.0, distance(root, cameraPosition));`,
      );
    };
    const per = world.mobile ? 900 : 3400;
    const o = new THREE.Object3D(), c = new THREE.Color();
    return Array.from({ length: CHUNKS }, (_, k) => {
      const m = new THREE.InstancedMesh(geo, mat, per);
      let n = 0;
      for (let i = 0; i < per; i++) {
        const z = FROM - (k + Math.random()) * CHUNK;
        const x = (Math.random() < 0.5 ? -1 : 1) * Math.pow(Math.random(), 1.5) * 24;
        const patch = noise(x * 0.45 + 60, z * 0.45 + 90);
        const road = Math.abs(x - Math.sin(z * 0.13) * 0.35);
        if (road < 0.75 || patch < 0.28) continue;
        if (Math.hypot(x - YURT.x, z - YURT.z) < 2.65 || Math.hypot(x - FIRE.x, z - FIRE.z) < 1) continue;
        if (STONES.some((s) => Math.hypot(x - s.x, z - s.z) < 0.42)) continue;
        o.position.set(x, groundHeight(x, z) - 0.02, z);
        o.rotation.set(0, Math.random() * 6.28, 0);
        const s = (0.45 + Math.random() * 0.55) * (0.6 + patch * 0.9) * Math.min(1, 0.45 + road * 0.3);
        o.scale.set(s * 1.25, s, s * 1.25);
        o.updateMatrix();
        m.setMatrixAt(n, o.matrix);
        m.setColorAt(n++, c.setHSL(0.115 + Math.random() * 0.055, 0.3 + Math.random() * 0.15, 0.34 + Math.random() * 0.2));
      }
      m.count = n;
      m.receiveShadow = true;
      m.computeBoundingSphere();
      return m;
    });
  }, [time]);

  useFrame(({ camera }, dt) => {
    if (!world.reduced) time.value += dt;
    chunks.forEach((m, k) => {
      const mid = FROM - (k + 0.5) * CHUNK;
      m.visible = camera.position.z - mid < 56 && mid - camera.position.z < CHUNK;
    });
  });

  return (
    <group>
      {chunks.map((m, k) => (
        <primitive key={k} object={m} />
      ))}
    </group>
  );
}
