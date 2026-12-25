// Ұшқындар мен қар: позициялар бір рет жасалады, қозғалыс шейдерде (CPU жүктемесі жоқ).
import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../lib/store';
import { driftFragment, driftVertex } from './shared';

type Props = {
  count: number;
  area: [number, number, number];
  position: [number, number, number];
  speed: number;
  size: number;
  color: string;
  color2?: string;
  opacity?: { value: number };
  additive?: boolean;
};

export function DriftPoints({ count, area, position, speed, size, color, color2, opacity, additive = true }: Props) {
  const gl = useThree((s) => s.gl);
  const { geo, mat } = useMemo(() => {
    const n = world.mobile ? Math.ceil(count * 0.45) : count;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(Math.random());
      const a = Math.random() * Math.PI * 2;
      pos.set([Math.cos(a) * r * area[0], Math.random() * area[1], Math.sin(a) * r * area[2]], i * 3);
      seed[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, area[1] / 2, 0), Math.max(...area) * 1.5);
    const mat = new THREE.ShaderMaterial({
      vertexShader: driftVertex,
      fragmentShader: driftFragment,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uTime: { value: Math.random() * 100 },
        uSize: { value: size },
        uSpeed: { value: speed },
        uHeight: { value: area[1] },
        uPR: { value: Math.min(2, gl.getPixelRatio()) },
        uColor: { value: new THREE.Color(color) },
        uColor2: { value: new THREE.Color(color2 ?? color) },
        uOpacity: opacity ?? { value: 1 },
      },
    });
    return { geo, mat };
  }, [count, area, size, speed, color, color2, opacity, additive, gl]);

  useFrame((_, dt) => {
    mat.uniforms.uTime.value += world.reduced ? dt * 0.25 : dt;
  });

  return <points geometry={geo} material={mat} position={position} />;
}
