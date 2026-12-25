// Толқынды дала: құрғақ шөп пен топырақ, ортасында таптаурын жол. «Асқар тау» бөлімінде тау маңын қар басады.
import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../lib/store';
import { groundHeight, MOUNTAIN, smooth } from './shared';
import { surface } from './materials';
import { dawnAmount } from './SkyScene';

export const snowUniform = { value: 0 };

export function TerrainScene() {
  const geo = useMemo(() => {
    const seg = world.mobile ? [100, 140] : [210, 280];
    const g = new THREE.PlaneGeometry(420, 560, seg[0], seg[1]);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -210);
    const p = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      p.setY(i, groundHeight(p.getX(i), p.getZ(i)));
      uv.setXY(i, p.getX(i) / 4.5, p.getZ(i) / 4.5);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#8d8259', ...surface('ground'), normalScale: new THREE.Vector2(0.9, 0.9) });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSnow = snowUniform;
      sh.uniforms.uSnowC = { value: new THREE.Vector2(MOUNTAIN.x + 6, MOUNTAIN.z + 30) };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; uniform float uSnow; uniform vec2 uSnowC;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           // ірі дақтар текстураның қайталануын жасырады
           float macro = texture2D(map, vWPos.xz * 0.013).g;
           float mid = texture2D(map, vWPos.zx * 0.061 + 0.37).g;
           diffuseColor.rgb *= 0.45 + macro * 0.9 + mid * 0.7;
           float road = (1.0 - smoothstep(0.5, 1.5, abs(vWPos.x - sin(vWPos.z * 0.13) * 0.35) + (mid - 0.4) * 0.8)) * smoothstep(14.0, 4.0, vWPos.z) * smoothstep(-205.0, -190.0, vWPos.z);
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.225, 0.15) * (0.6 + mid), road * 0.75);
           float sd = distance(vWPos.xz, uSnowC);
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.85, 0.94) * (0.85 + 0.25 * mid), uSnow * (1.0 - smoothstep(55.0, 110.0, sd + mid * 30.0)));`,
        );
    };
    return m;
  }, []);

  useFrame(() => {
    const a = world.local[5] * 6;
    const fall = world.s >= 5 ? (world.s < 6 ? smooth(4, 4.9, a) : 1) : 0;
    snowUniform.value = fall * (1 - dawnAmount() * 0.35);
  });

  return <mesh geometry={geo} material={mat} receiveShadow />;
}
