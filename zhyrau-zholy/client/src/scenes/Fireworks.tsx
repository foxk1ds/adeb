// Тестте үздік нәтиже болса — камера алдында ұшқын-салют.
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../lib/store';
import { glowTexture } from './shared';

const palette = ['#E8B04B', '#D9622B', '#F4EBD9', '#F2A07B'].map((c) => new THREE.Color(c));

export function Fireworks() {
  const gl = useThree((s) => s.gl);
  const ref = useRef<THREE.Points>(null!);
  const last = useRef(-1);
  const n = world.mobile ? 360 : 900;
  const { geo, mat, vel, start } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    const mat = new THREE.PointsMaterial({
      size: 0.5 * Math.min(2, gl.getPixelRatio()),
      map: glowTexture(), // дөңгелек ұшқын
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo, mat, vel: new Float32Array(n * 3), start: new Float32Array(n * 3) };
  }, [n, gl]);
  const born = useRef(0);

  useFrame(({ camera }, dt) => {
    const now = performance.now() / 1000;
    if (world.fireworksAt !== last.current && world.fireworksAt > 0) {
      last.current = world.fireworksAt;
      born.current = now;
      const fwd = camera.getWorldDirection(new THREE.Vector3());
      const right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize();
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const col = geo.attributes.color as THREE.BufferAttribute;
      const bursts = 5;
      for (let i = 0; i < n; i++) {
        const b = i % bursts;
        const centre = camera.position.clone().addScaledVector(fwd, 16).addScaledVector(right, (b - 2) * 4.5).add(new THREE.Vector3(0, 2 + (b % 2) * 2.5, 0));
        const dir = new THREE.Vector3().randomDirection().multiplyScalar(4 + Math.random() * 3);
        start.set([centre.x, centre.y, centre.z], i * 3);
        vel.set([dir.x, dir.y, dir.z], i * 3);
        pos.setXYZ(i, centre.x, centre.y, centre.z);
        const c = palette[(b + (i % 3)) % palette.length];
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
    const age = now - born.current;
    const on = born.current > 0 && age < 3;
    ref.current.visible = on;
    if (!on) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) {
      vel[i * 3 + 1] -= 3.2 * dt;
      vel[i * 3] *= 0.985;
      vel[i * 3 + 2] *= 0.985;
      pos.setXYZ(i, pos.getX(i) + vel[i * 3] * dt, pos.getY(i) + vel[i * 3 + 1] * dt, pos.getZ(i) + vel[i * 3 + 2] * dt);
    }
    pos.needsUpdate = true;
    mat.opacity = 1 - age / 3;
  });

  return <points ref={ref} geometry={geo} material={mat} visible={false} frustumCulled={false} />;
}
