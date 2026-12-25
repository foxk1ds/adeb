// «Асқар таудың өлгені»: бес бейне кезекпен — тау мұнары, бұлт, Ай мен Күннің батуы, көлдің қатуы, қар.
// Соңында бөлшектер «Жақсының аты өлмейді, ғалымның хаты өлмейді» жолына жиналады.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../lib/store';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { discTexture, glowTexture, groundHeight, LAKE, MOUNTAIN, smooth } from './shared';
import { cloudTexture, fbm, moonTexture, ridged, surface } from './materials';
import { dawnAmount } from './SkyScene';
import { snowUniform } from './TerrainScene';
import { DriftPoints } from './DriftPoints';

const stageA = () => (world.s < 5 ? 0 : world.s >= 6 ? 6 : world.local[5] * 6);
const H = 36;

/** Тау биіктігі (MOUNTAIN-ға қатысты): бас шың, екі жанама шың, қырлы жоталар */
function peakHeight(x: number, z: number) {
  const wx = x + (fbm(x * 0.05 + 50, z * 0.05 + 50, 3) - 0.5) * 11, wz = z + (fbm(x * 0.05 + 90, z * 0.05 + 20, 3) - 0.5) * 11;
  const cone = (cx: number, cz: number, h: number, r: number) => {
    const dz = wz - cz;
    const d = Math.hypot((wx - cx) / r, dz / (dz > 0 ? r * 0.74 : r)); // көл жағы тіктеу
    return h * Math.pow(Math.max(0, 1 - d), 1.25);
  };
  const m = Math.max(cone(0, -4, H + 5, 44), cone(-30, -16, 24, 36), cone(20, -14, 13, 23));
  const k = Math.min(1, m / 7);
  return m + (ridged(x * 0.055 + 11, z * 0.055 + 31, 7) - 0.36) * 13 * k * (0.55 + 0.45 * Math.min(1, m / 24)) - 2.2 * (1 - k);
}

function relief(w: number, d: number, sx: number, sz: number, height: (x: number, z: number) => number, snowFrom: number, snowTo: number) {
  const g = new THREE.PlaneGeometry(w, d, sx, sz);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute;
  const col = new Float32Array(p.count * 3);
  const dark = new THREE.Color('#5d5752'), light = new THREE.Color('#96897a'), snow = new THREE.Color('#eef2fa'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    uv.setXY(i, x * 0.09, (y - z) * 0.075);
    const f = fbm(x * 0.22 + 60, z * 0.22 + 60, 4);
    c.lerpColors(dark, light, f);
    // қар биікте және жатық беткейде ғана тұрады
    c.lerp(snow, smooth(snowFrom, snowTo, y + (f - 0.5) * 12) * smooth(0.42, 0.68, n.getY(i)));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function Mountain() {
  const { peak, range, mat } = useMemo(() => {
    const q = world.mobile ? 130 : 280;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, ...surface('rock'), normalScale: new THREE.Vector2(1.1, 1.1) });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uSnow = snowUniform;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = normal.y;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vUp; uniform float uSnow;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.85, 0.94), uSnow * 0.9 * smoothstep(0.5, 0.78, vUp));');
    };
    return {
      peak: relief(150, 110, q, Math.round(q * 0.75), peakHeight, 13, 20),
      // көкжиектегі алыс жоталар
      range: relief(460, 70, world.mobile ? 160 : 300, 40, (x, z) => (ridged(x * 0.021 + 70, z * 0.03 + 12, 6) * 17 - 1) * Math.pow(Math.max(0, 1 - Math.abs(z) / 35), 0.7) - 3, 6, 11),
      mat,
    };
  }, []);
  return (
    <>
      <mesh geometry={peak} material={mat} position={[MOUNTAIN.x, 0, MOUNTAIN.z]} />
      <mesh geometry={range} material={mat} position={[0, 0, -388]} />
    </>
  );
}

const lakeShader = {
  name: 'Lake',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uIce: { value: 0 },
    uDawn: { value: 0 },
    uWaves: { value: null },
    uStone: { value: null },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix; varying vec4 vProj; varying vec3 vW;
    void main() {
      vProj = textureMatrix * vec4(position, 1.0);
      vW = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse, uWaves, uStone; uniform float uTime, uIce, uDawn; varying vec4 vProj; varying vec3 vW;
    void main() {
      vec2 n = texture2D(uWaves, vW.xz * 0.09 + uTime * vec2(0.010, 0.014)).xy + texture2D(uWaves, vW.zx * 0.21 - uTime * vec2(0.013, 0.008)).xy - 1.0;
      vec2 uv = vProj.xy / vProj.w + n * mix(0.035, 0.012, uIce);
      vec3 refl = texture2D(tDiffuse, uv).rgb;
      vec3 V = normalize(cameraPosition - vW);
      float fres = 0.06 + 0.94 * pow(1.0 - max(V.y + n.x * 0.12, 0.0), 4.0);
      vec3 water = mix(vec3(0.004, 0.014, 0.026), vec3(0.05, 0.05, 0.07), uDawn) + refl * (0.25 + 0.75 * fres);
      // мұз: ақшыл бет, жарықтар, бұлыңғыр шағылыс
      float s = texture2D(uStone, vW.xz * 0.06).g, s2 = texture2D(uStone, vW.zx * 0.17 + 0.3).g;
      float crack = smoothstep(0.035, 0.0, abs(s - 0.62)) + 0.5 * smoothstep(0.03, 0.0, abs(s2 - 0.6));
      vec3 iceC = mix(vec3(0.085, 0.13, 0.21), vec3(0.42, 0.36, 0.40), uDawn) * (0.55 + s * 0.8) + crack * vec3(0.10, 0.13, 0.17);
      vec3 ice = mix(iceC, refl, 0.22 + 0.3 * fres);
      // мұз жағадан ортаға қарай қатады
      float edge = smoothstep(0.0, 0.12, uIce * 1.25 - (1.0 - length(vW.xz - vec2(${LAKE.x.toFixed(1)}, ${LAKE.z.toFixed(1)})) / ${(LAKE.r + 1).toFixed(1)}) - s2 * 0.12);
      // жаға сызығы: groundHeight-тағы пішінмен бірдей, шеті жұмсақ
      vec2 q = vW.xz - vec2(${LAKE.x.toFixed(1)}, ${LAKE.z.toFixed(1)});
      float th = atan(q.y, q.x);
      float dl = length(q) * (1.0 + 0.09 * sin(th * 3.0 + 1.0) + 0.05 * sin(th * 7.0));
      gl_FragColor = vec4(mix(water, ice, edge * step(0.001, uIce)), smoothstep(${(LAKE.r + 1.9).toFixed(1)}, ${(LAKE.r + 1).toFixed(1)}, dl + s2 * 0.5));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

function Lake() {
  const lake = useMemo(() => {
    const q = world.mobile ? 512 : 1024;
    const r = new Reflector(new THREE.CircleGeometry(LAKE.r + 3, 64), { textureWidth: q, textureHeight: q, clipBias: 0.02, shader: lakeShader });
    r.rotation.x = -Math.PI / 2;
    r.position.set(LAKE.x, groundHeight(LAKE.x, LAKE.z) + 0.42, LAKE.z);
    (r.material as THREE.ShaderMaterial).transparent = true;
    const u = (r.material as THREE.ShaderMaterial).uniforms;
    u.uWaves.value = surface('water').normalMap;
    u.uStone.value = surface('stone').map;
    return r;
  }, []);
  useEffect(() => () => lake.dispose(), [lake]);
  useFrame((_, dt) => {
    lake.visible = world.s > 4.2; // басқа бөлімдерде шағылыс есептелмейді
    const u = (lake.material as THREE.ShaderMaterial).uniforms;
    if (!world.reduced) u.uTime.value += dt;
    u.uIce.value = smooth(2.9, 3.8, stageA());
    u.uDawn.value = dawnAmount();
  });
  return <primitive object={lake} />;
}

const textVertex = /* glsl */ `
  uniform float uMorph; uniform float uTime; uniform float uPR;
  attribute vec3 aTarget; attribute float aSeed;
  varying float vSeed;
  void main() {
    float m = smoothstep(aSeed * 0.35, 0.65 + aSeed * 0.35, uMorph);
    vec3 drift = position + vec3(sin(uTime * 0.3 + aSeed * 30.0), -mod(uTime * (0.6 + aSeed), 14.0), cos(uTime * 0.2 + aSeed * 9.0));
    vec3 p = mix(drift, aTarget + vec3(0.0, sin(uTime + aSeed * 6.0) * 0.03, 0.0), m);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.5 + m * 0.25) * uPR * (36.0 / -mv.z);
    vSeed = aSeed;
  }`;
const textFragment = /* glsl */ `
  uniform float uOpacity; varying float vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    vec3 col = mix(vec3(0.80, 0.50, 0.13), vec3(0.95, 0.78, 0.45), vSeed) * 0.9;
    gl_FragColor = vec4(col, smoothstep(0.5, 0.1, d) * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function ParticleText() {
  const gl = useThree((s) => s.gl);
  const ref = useRef<THREE.Points>(null!);
  const shade = useRef<THREE.SpriteMaterial>(null!);
  const shadeTex = useMemo(() => glowTexture('rgba(10,13,32,1)', 'rgba(10,13,32,0)', 1.6), []);
  const { geo, mat } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1400;
    c.height = 380;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const l1 = 'Жақсының аты өлмейді,', l2 = 'ғалымның хаты өлмейді';
    let fs = 128;
    do {
      g.font = `${fs}px "Yeseva One", serif`;
      fs -= 4;
    } while (Math.max(g.measureText(l1).width, g.measureText(l2).width) > c.width - 60);
    g.fillText(l1, 700, 110);
    g.fillText(l2, 700, 270);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const pts: number[] = [];
    const stepPx = world.mobile ? 4 : 2;
    for (let y = 0; y < c.height; y += stepPx)
      for (let x = 0; x < c.width; x += stepPx) if (data[(y * c.width + x) * 4 + 3] > 128) pts.push(x, y);
    const n = pts.length / 2;
    const pos = new Float32Array(n * 3), tgt = new Float32Array(n * 3), seed = new Float32Array(n);
    const scale = (world.mobile ? 10.5 : 15.5) / c.width;
    for (let i = 0; i < n; i++) {
      tgt.set([(pts[i * 2] - c.width / 2) * scale, -(pts[i * 2 + 1] - c.height / 2) * scale, 0], i * 3);
      pos.set([(Math.random() - 0.5) * 40, Math.random() * 14 + 4, (Math.random() - 0.5) * 16], i * 3);
      seed[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aTarget', new THREE.BufferAttribute(tgt, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40);
    const mat = new THREE.ShaderMaterial({
      vertexShader: textVertex,
      fragmentShader: textFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uMorph: { value: 0 }, uTime: { value: 0 }, uOpacity: { value: 0 }, uPR: { value: Math.min(2, gl.getPixelRatio()) } },
    });
    return { geo, mat };
  }, [gl]);

  useFrame(({ camera }, dt) => {
    const a = stageA();
    mat.uniforms.uTime.value += world.reduced ? dt * 0.2 : dt;
    mat.uniforms.uMorph.value = world.reduced ? (a > 5.2 ? 1 : 0) : smooth(5.0, 5.75, a);
    mat.uniforms.uOpacity.value = smooth(4.3, 5.0, a) * (world.s < 6 ? 1 : 1 - smooth(6.0, 6.35, world.s));
    shade.current.opacity = mat.uniforms.uOpacity.value * mat.uniforms.uMorph.value * 0.85;
    ref.current.visible = mat.uniforms.uOpacity.value > 0.01;
    ref.current.quaternion.copy(camera.quaternion);
  });

  return (
    <group position={world.mobile ? [-11.2, 15.5, -238] : [-6, 11.5, -238]}>
      {/* қарлы беткейде жазу оқылуы үшін артындағы көлеңке */}
      <sprite scale={world.mobile ? [17, 9, 1] : [27, 13, 1]} position={[0, 0, -1]} renderOrder={1}>
        <spriteMaterial ref={shade} map={shadeTex} transparent depthWrite={false} opacity={0} />
      </sprite>
      <points ref={ref} geometry={geo} material={mat} renderOrder={2} />
    </group>
  );
}

export function MountainScene() {
  const mist = useRef<THREE.Group>(null!);
  const cloudL = useRef<THREE.Group>(null!);
  const cloudR = useRef<THREE.Group>(null!);
  const sun = useRef<THREE.Group>(null!);
  const moon = useRef<THREE.Group>(null!);
  const snowOpacity = useMemo(() => ({ value: 0 }), []);
  const clouds = useMemo(() => [1, 2, 3].map(cloudTexture), []);
  const cloudColor = useMemo(() => new THREE.Color(), []);
  const disc = useMemo(() => discTexture(), []);
  const moonFace = useMemo(() => moonTexture(), []);
  const sunTex = useMemo(() => glowTexture('rgba(255,170,100,1)', 'rgba(217,98,43,0)'), []);
  const moonTex = useMemo(() => glowTexture('rgba(244,235,217,1)', 'rgba(244,235,217,0)'), []);
  const puffs = useMemo(() => Array.from({ length: 6 }, (_, i) => [i * 3.6 - 9, Math.sin(i * 2.1) * 1.5, Math.cos(i * 1.7) * 2] as const), []);

  useFrame(({ clock }) => {
    const a = stageA();
    const t = clock.elapsedTime;
    // 1. мұнар тау басын шалады
    const m = smooth(0.05, 0.8, a);
    mist.current.children.forEach((c, k) => {
      ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = m * 0.6;
      c.position.x = Math.sin(t * 0.15 + k) * 4;
    });
    // 2. бұлттар тауға келіп, аса алмай тоқтайды
    cloudColor.set('#4a557f').lerp(new THREE.Color('#e0a59a'), dawnAmount());
    [mist, cloudL, cloudR].forEach((g) => g.current.children.forEach((c) => ((c as THREE.Sprite).material as THREE.SpriteMaterial).color.copy(cloudColor)));
    const cl = smooth(0.9, 1.8, a);
    cloudL.current.position.set(MOUNTAIN.x - 70 + cl * 40, 22, MOUNTAIN.z + 18);
    cloudR.current.position.set(MOUNTAIN.x + 70 - cl * 40, 20, MOUNTAIN.z + 14);
    const cv = smooth(0.7, 1.2, a) * (1 - smooth(4.2, 5, a) * 0.6);
    [cloudL, cloudR].forEach((g) =>
      g.current.children.forEach((c) => (((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = cv * 0.85)),
    );
    // 3. Ай мен Күн еңкейіп батады
    const set = smooth(1.9, 2.9, a);
    const vis = smooth(1.6, 2.0, a);
    sun.current.position.set(MOUNTAIN.x + 40, 27 - set * 30, MOUNTAIN.z - 26);
    moon.current.position.set(MOUNTAIN.x + 25, 39 - set * 34, MOUNTAIN.z - 30);
    sun.current.visible = moon.current.visible = vis > 0.01 && set < 0.999;
    // 4. көлдің қатуы — Lake ішінде
    // 5. қар жауады
    snowOpacity.value = smooth(3.8, 4.4, a) * (1 - smooth(6.2, 7, world.s));
  });

  return (
    <group>
      <Mountain />
      <group ref={mist} position={[MOUNTAIN.x, 30, MOUNTAIN.z + 6]}>
        {[0, 1, 2, 3].map((k) => (
          <sprite key={k} position={[0, k * 1.6 - 1, k]} scale={[30 - k * 3, 11, 1]}>
            <spriteMaterial map={clouds[k % 3]} transparent depthWrite={false} opacity={0} />
          </sprite>
        ))}
      </group>
      {[cloudL, cloudR].map((r, j) => (
        <group key={j} ref={r}>
          {puffs.map((p, k) => (
            <sprite key={k} position={[p[0] * (j ? -1 : 1), p[1], p[2]]} scale={[15 + (k % 3) * 3, 8 + (k % 2) * 2, 1]}>
              <spriteMaterial map={clouds[k % 3]} transparent depthWrite={false} opacity={0} />
            </sprite>
          ))}
        </group>
      ))}
      <group ref={sun} visible={false}>
        <sprite scale={[8.4, 8.4, 1]}>
          <spriteMaterial map={disc} transparent depthWrite={false} fog={false} color={[2.6, 1.15, 0.45]} />
        </sprite>
        <sprite scale={[24, 24, 1]}>
          <spriteMaterial map={sunTex} opacity={0.5} fog={false} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </group>
      <group ref={moon} visible={false}>
        <sprite scale={[5, 5, 1]}>
          <spriteMaterial map={moonFace} transparent depthWrite={false} fog={false} />
        </sprite>
        <sprite scale={[14, 14, 1]}>
          <spriteMaterial map={moonTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.3} />
        </sprite>
      </group>
      <Lake />
      <DriftPoints count={1400} area={[40, 32, 30]} position={[MOUNTAIN.x + 8, 0, MOUNTAIN.z + 40]} speed={-1.6} size={1.8} color="#ffffff" opacity={snowOpacity} additive={false} />
      <ParticleText />
    </group>
  );
}
