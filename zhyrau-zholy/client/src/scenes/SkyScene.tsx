// Аспан: түннен таңға дейінгі градиент, мыңдаған жұлдыз, ай, таң күні. Камераға ілесіп жүреді.
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../lib/store';
import { C, discTexture, glowTexture, smooth } from './shared';
import { moonTexture } from './materials';

export function dawnAmount() {
  const s = world.s;
  if (s < 5) return 0;
  const askarEnd = smooth(0.84, 1, world.local[5]) * 0.3;
  return Math.min(1, (s >= 6 ? 0.3 + (s - 6) * 0.35 : askarEnd + (s - 5) * 0.3));
}

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const skyFragment = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uDawn;
  varying vec3 vDir;
  float hash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fb(vec3 p) { return vn(p) * 0.5 + vn(p * 2.1) * 0.27 + vn(p * 4.3) * 0.15 + vn(p * 8.9) * 0.08; }
  void main() {
    float h = clamp(vDir.y, -0.2, 1.0);
    vec3 col = mix(uHorizon, uTop, smoothstep(-0.05, 0.55, h));
    float sun = max(dot(normalize(vDir), uSunDir), 0.0);
    col += uSunColor * (pow(sun, 8.0) * 0.3 + pow(sun, 70.0) * 0.8) * uDawn;
    // Құс жолы
    vec3 d = normalize(vDir);
    float band = exp(-pow(dot(d, normalize(vec3(0.62, 0.5, 0.42))) * 4.6, 2.0)) * smoothstep(0.0, 0.3, d.y) * (1.0 - uDawn);
    if (band > 0.01) {
      float n = fb(d * 9.0 + 3.0), dust = smoothstep(0.45, 0.62, fb(d * 14.0 + 11.0));
      col += band * n * n * (1.0 - dust * 0.8) * vec3(0.15, 0.15, 0.2);
    }
    // көкжиектегі жұқа бұлт таң алдында боялады
    float cl = smoothstep(0.5, 0.75, fb(vec3(d.x * 5.0, d.y * 26.0, d.z * 5.0))) * smoothstep(0.0, 0.08, d.y) * smoothstep(0.42, 0.12, d.y);
    col = mix(col, mix(uHorizon * 1.5, uSunColor, pow(sun, 3.0)), cl * uDawn * 0.55);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const starVertex = /* glsl */ `
  uniform float uTime; uniform float uPR; attribute float aSeed; varying float vTw;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vTw = (0.25 + 0.75 * aSeed * aSeed) * (0.75 + 0.25 * sin(uTime * (0.6 + aSeed * 2.0) + aSeed * 40.0));
    gl_PointSize = (0.8 + pow(aSeed, 9.0) * 3.2) * uPR;
  }`;
const starFragment = /* glsl */ `
  uniform float uOpacity; varying float vTw;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vec3(1.0, 0.96, 0.88), smoothstep(0.5, 0.05, d) * vTw * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const nightTop = new THREE.Color('#080c1d'), dawnTop = new THREE.Color('#33407a');
const nightHor = new THREE.Color('#29325a'), dawnHor = new THREE.Color('#e08a5e');
const nightFog = new THREE.Color('#20284a'), dawnFog = new THREE.Color('#b87866');
const tmp = new THREE.Color();
export const SUN_DIR = new THREE.Vector3(0.12, 0.02, -1).normalize();
const MOON_DIR = new THREE.Vector3(-0.55, 0.42, -1).normalize();

export function SkyScene() {
  const group = useRef<THREE.Group>(null!);
  const moon = useRef<THREE.Group>(null!);
  const sun = useRef<THREE.Group>(null!);
  const hemi = useRef<THREE.HemisphereLight>(null!);
  const moonLight = useRef<THREE.DirectionalLight>(null!);
  const sunLight = useRef<THREE.DirectionalLight>(null!);
  const { scene, gl } = useThree();
  const focus = useMemo(() => new THREE.Vector3(), []);
  const moonTex = useMemo(() => moonTexture(), []);

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: nightTop.clone() },
          uHorizon: { value: nightHor.clone() },
          uSunDir: { value: SUN_DIR.clone() },
          uSunColor: { value: new THREE.Color('#ffcf9a') },
          uDawn: { value: 0 },
        },
      }),
    [],
  );

  const stars = useMemo(() => {
    const n = world.mobile ? 2200 : 6000;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2;
      const y = Math.pow(Math.random(), 0.8) * 0.98 + 0.02;
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(u) * r * 400, y * 400, Math.sin(u) * r * 400], i * 3);
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: starVertex,
      fragmentShader: starFragment,
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 }, uPR: { value: Math.min(2, gl.getPixelRatio()) } },
    });
    return { g, m };
  }, [gl]);

  const moonGlow = useMemo(() => glowTexture('rgba(244,235,217,0.9)', 'rgba(244,235,217,0)'), []);
  const sunDisc = useMemo(() => discTexture(), []);
  const sunGlow = useMemo(() => glowTexture('rgba(255,214,160,1)', 'rgba(242,160,123,0)'), []);

  useMemo(() => {
    scene.fog = new THREE.Fog(nightFog.clone(), 25, 230);
    // бейнелі жарық: беттер түнгі аспанды шағылыстырады
    const env = new THREE.Scene();
    env.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(10, 24, 12),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          vertexShader: skyVertex,
          fragmentShader: `varying vec3 vDir; void main() {
            vec3 c = mix(vec3(0.10, 0.085, 0.07), mix(vec3(0.34, 0.38, 0.62), vec3(0.10, 0.14, 0.34), smoothstep(0.0, 0.7, vDir.y)), smoothstep(-0.12, 0.06, vDir.y));
            c += vec3(1.0, 1.1, 1.5) * 5.0 * pow(max(dot(normalize(vDir), normalize(vec3(-0.8, 0.55, -0.1))), 0.0), 60.0);
            gl_FragColor = vec4(c, 1.0); }`,
        }),
      ),
    );
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(env, 0.02).texture;
    pm.dispose();
    scene.background = nightTop.clone();
  }, [scene, gl]);

  useFrame((state, dt) => {
    const d = dawnAmount();
    group.current.position.copy(state.camera.position);
    skyMat.uniforms.uDawn.value = d;
    (skyMat.uniforms.uTop.value as THREE.Color).lerpColors(nightTop, dawnTop, d);
    (skyMat.uniforms.uHorizon.value as THREE.Color).lerpColors(nightHor, dawnHor, d);
    if (!world.reduced) stars.m.uniforms.uTime.value += dt;
    stars.m.uniforms.uOpacity.value = 1 - d * 0.92;
    (scene.fog as THREE.Fog).color.copy(tmp.lerpColors(nightFog, dawnFog, d));
    moon.current.position.copy(MOON_DIR).multiplyScalar(360);
    moon.current.position.y -= smooth(4.3, 4.95, world.s) * 300; // «Асқар тауда» Ай өз сахнасында батады
    moon.current.visible = world.s < 5;
    // күн көкжиектен көтеріледі
    sun.current.position.set(SUN_DIR.x * 380, -30 + d * 70, SUN_DIR.z * 380);
    sun.current.visible = d > 0.02;
    skyMat.uniforms.uSunDir.value.copy(sun.current.position).normalize();
    scene.environmentIntensity = 0.75 - d * 0.4;
    hemi.current.intensity = 0.5 + d * 0.6;
    hemi.current.color.lerpColors(tmp.set('#5b6aa8'), C.dawn, d);
    moonLight.current.intensity = 2.1 * (1 - d);
    sunLight.current.intensity = 2.8 * d;
    // көлеңке аймағы камераның алдымен бірге жүреді (торға байланған — жыпылықтамайды)
    state.camera.getWorldDirection(focus).multiplyScalar(13).add(state.camera.position);
    focus.set(Math.round(focus.x * 2) / 2, 0, Math.round(focus.z * 2) / 2);
    moonLight.current.target.position.copy(focus);
    moonLight.current.target.updateMatrixWorld();
    moonLight.current.position.set(-52, 46, -14).add(focus);
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={['#5b6aa8', '#0B1026', 0.55]} />
      <directionalLight ref={moonLight} color="#a9bcff" intensity={2.1} castShadow shadow-mapSize={world.mobile ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-19, 19, 19, -19, 1, 130]} />
      </directionalLight>
      <directionalLight ref={sunLight} position={[20, 18, -120]} color="#ffb38a" intensity={0} />
      <group ref={group}>
        <mesh material={skyMat} renderOrder={-10}>
          <sphereGeometry args={[450, 32, 16]} />
        </mesh>
        <points geometry={stars.g} material={stars.m} renderOrder={-9} />
        <group ref={moon}>
          <sprite scale={[21, 21, 1]} renderOrder={-7}>
            <spriteMaterial map={moonTex} transparent depthWrite={false} fog={false} color={[1.15, 1.15, 1.15]} />
          </sprite>
          <sprite scale={[86, 86, 1]} renderOrder={-8}>
            <spriteMaterial map={moonGlow} transparent depthWrite={false} fog={false} opacity={0.28} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
        <group ref={sun}>
          <sprite scale={[34, 34, 1]} renderOrder={-7}>
            <spriteMaterial map={sunDisc} transparent depthWrite={false} fog={false} color={[3, 2.5, 1.8]} />
          </sprite>
          <sprite scale={[150, 150, 1]} renderOrder={-8}>
            <spriteMaterial map={sunGlow} opacity={0.6} transparent depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
      </group>
    </>
  );
}
