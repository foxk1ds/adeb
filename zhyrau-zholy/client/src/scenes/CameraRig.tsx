// Камера: GSAP ScrollTrigger есептеген world.s / world.local мәндерін кадр сайын оқып, жұмсақ жүреді.
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../lib/store';
import { lanternPos, pose, smooth } from './shared';

const p0 = new THREE.Vector3(), l0 = new THREE.Vector3();
const p1 = new THREE.Vector3(), l1 = new THREE.Vector3();
const targetPos = new THREE.Vector3(), targetLook = new THREE.Vector3();
const look = new THREE.Vector3(-0.9, 2.3, -1.5);
const lp = new THREE.Vector3();

export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  useFrame((state, dt) => {
    const s = world.s;
    const i = Math.min(8, Math.floor(s));
    const t = s - i;
    pose(i, i === 8 ? world.local[8] : 1, p0, l0);
    if (t > 0 && i < 8) {
      pose(i + 1, 0, p1, l1);
      const e = smooth(0, 1, t);
      targetPos.lerpVectors(p0, p1, e);
      targetLook.lerpVectors(l0, l1, e);
      // өту кезінде камера сәл жоғары көтеріліп, жолды көрсетеді
      targetPos.y += Math.sin(Math.PI * e) * 1.6;
    } else {
      pose(i, world.local[i], targetPos, targetLook);
    }

    // таңдалған фонарьға жақындау
    if (world.focusLantern >= 0) {
      lanternPos(world.focusLantern, lp);
      const narrow = size.width < 820;
      // фонарь панельдің оң жағында (телефонда — жоғарғы жағында) көрінеді
      const dx = narrow ? 0 : -2.4, dy = narrow ? -1.6 : -0.1;
      targetPos.set(lp.x + dx, lp.y + dy, lp.z + (narrow ? 7.5 : 5.5));
      targetLook.set(lp.x + dx, lp.y + dy, lp.z);
    }

    // басты бетте камера «тыныс алады» және тышқанға сәл ереді
    if (!world.reduced) {
      const tt = state.clock.elapsedTime;
      const w = 1 - smooth(0.6, 1.4, s) * 0.6;
      targetPos.y += Math.sin(tt * 0.6) * 0.08 * w;
      targetPos.x += world.mouse.x * 0.5 * w;
      targetPos.y += world.mouse.y * 0.25 * w;
    }

    const k = 1 - Math.exp(-dt * (world.reduced ? 10 : 3.2));
    camera.position.lerp(targetPos, k);
    look.lerp(targetLook, k);
    camera.lookAt(look);
  });
  return null;
}
