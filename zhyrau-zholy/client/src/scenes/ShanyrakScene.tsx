// «Абылай хан және жырау»: дала үстінде баяу айналатын шаңырақ.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { glowTexture, SHANYRAK } from './shared';
import { bandTexture, surface } from './materials';
import { world } from '../lib/store';

const UYQ = 40;

export function ShanyrakScene() {
  const spin = useRef<THREE.Group>(null!);
  const glow = useMemo(() => glowTexture('rgba(232,176,75,0.7)', 'rgba(232,176,75,0)'), []);
  const { arcs, rim, ties, uyq, tips } = useMemo(() => {
    const wood = new THREE.MeshStandardMaterial({ color: '#c07a40', ...surface('wood', 1, 1), normalScale: new THREE.Vector2(1.2, 1.2) });
    // тоғын: қимасы төртбұрыштау, жиегі жұмырланған ағаш шеңбер
    const s = new THREE.Shape();
    const w = 0.15, h = 0.2, r = 0.05;
    s.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h);
    const rimGeo = new THREE.LatheGeometry(s.getPoints(6).map((p) => new THREE.Vector2(p.x + 2.4, p.y)), 128);
    rimGeo.computeVertexNormals();
    const rim = new THREE.Mesh(rimGeo, new THREE.MeshStandardMaterial({ color: '#b56c36', ...surface('wood', 1, 14, true), side: THREE.DoubleSide }));

    // күлдіреуіш: шеңбер ішіндегі иілген айқас таяқтар
    const arcMat = new THREE.MeshStandardMaterial({ color: '#cf8c4c', ...surface('wood', 1, 4, true) });
    const arcs: THREE.Mesh[] = [];
    for (const a of [0, Math.PI / 2])
      for (const off of [-0.5, -0.17, 0.17, 0.5]) {
        const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
        const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(off);
        const half = Math.sqrt(2.3 * 2.3 - off * off);
        const lift = a ? 1.3 : 1.18;
        const curve = new THREE.CubicBezierCurve3(
          dir.clone().multiplyScalar(-half).add(side),
          dir.clone().multiplyScalar(-half * 0.5).add(side).setY(lift * 0.72),
          dir.clone().multiplyScalar(half * 0.5).add(side).setY(lift * 0.72),
          dir.clone().multiplyScalar(half).add(side),
        );
        arcs.push(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.052, 12), arcMat));
      }
    // айқасқан жердегі қайыс байлам
    const strap = new THREE.MeshStandardMaterial({ color: '#7d2318', roughness: 0.8 });
    const ties = [-0.5, -0.17, 0.17, 0.5].flatMap((x) =>
      [-0.5, 0.5].map((z) => {
        const t = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 20), strap);
        t.position.set(x, 0.67, z);
        t.rotation.y = Math.PI / 4;
        return t;
      }),
    );

    // уықтар мен олардың боялған ұштары
    const uyq = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.05, 3.7, 10), wood, UYQ);
    const tips = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.043, 0.045, 0.42, 10), new THREE.MeshStandardMaterial({ map: bandTexture(1), roughness: 0.7 }), UYQ);
    const o = new THREE.Object3D();
    for (let i = 0; i < UYQ; i++) {
      const a = (i / UYQ) * Math.PI * 2, tilt = Math.PI / 2 - 0.42;
      for (const [m, d] of [[uyq, 0], [tips, 1.5]] as const) {
        o.position.set(Math.cos(a) * (4.1 - d * Math.sin(tilt)), -0.8 + d * Math.cos(tilt), Math.sin(a) * (4.1 - d * Math.sin(tilt)));
        o.rotation.set(0, -a, tilt);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
    }
    [rim, uyq, ...arcs].forEach((m) => (m.castShadow = m.receiveShadow = true));
    return { arcs, rim, ties, uyq, tips };
  }, []);

  useFrame((_, dt) => {
    if (!world.reduced) spin.current.rotation.y += dt * 0.12;
  });

  return (
    <group position={SHANYRAK}>
      <Float speed={world.reduced ? 0 : 1.2} rotationIntensity={0.15} floatIntensity={0.6}>
        <group ref={spin} rotation={[0.55, 0, 0]}>
          {[rim, uyq, tips, ...arcs, ...ties].map((m) => (
            <primitive key={m.uuid} object={m} />
          ))}
        </group>
      </Float>
      <sprite scale={[14, 14, 1]}>
        <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.14} />
      </sprite>
      <pointLight color="#ffc27a" intensity={42} distance={20} position={[0, -1.6, 3.4]} />
    </group>
  );
}
