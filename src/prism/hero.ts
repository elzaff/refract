// Hero: a clear crystal on mist. One click: it trembles, takes the light, slides left and throws a wide spectrum fan.
import * as THREE from 'three';
import { crystalGeometry, gemMaterial, GEM_TINT, glowTexture, Sparkles, studioEnvironment } from './gem';

export type BandId = 'projects' | 'journey' | 'recognition' | 'about';
/** Bottom to top across the fan; t is the band centre (0 = lower edge, 1 = upper edge). */
export const BANDS: { id: BandId; t: number }[] = [
  { id: 'about', t: 0.16 }, { id: 'recognition', t: 0.38 }, { id: 'journey', t: 0.56 }, { id: 'projects', t: 0.78 },
];

export interface FanLayout { x: number; y: number; angle: Record<BandId, number>; reach: number; open: number }

interface Options {
  revealed: boolean;
  mobile: boolean;
  reduced: boolean;
  onRevealed: () => void;
  onLayout: (f: FanLayout | null) => void;
}

export interface HeroStage {
  awaken(): void;
  skip(): void;
  replay(): void;
  setHover(id: BandId | null): void;
  setRunning(on: boolean): void;
  readonly awake: boolean;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
const easeBack = (v: number) => { const x = clamp01(v) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const WAKE = { tremble: 0.95, release: 0.95, slide: 1.1, fan: 1.3, reveal: 1.7 };

const isDark = () => document.documentElement.dataset.theme === 'dark';

export function createHero(canvas: HTMLCanvasElement, opts: Options): HeroStage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  // Backdrop: mist, the incoming white beam and the spectrum fan, drawn opaque so the crystal refracts them.
  const back = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: {
      uRes: { value: new THREE.Vector2(1, 1) }, uOrigin: { value: new THREE.Vector2() }, uTime: { value: 0 },
      uGrow: { value: 0 }, uBeam: { value: 0 }, uSpread: { value: 0.56 }, uTilt: { value: 0.05 },
      uHover: { value: -1 }, uHoverK: { value: 0 }, uBurst: { value: 0 }, uDark: { value: isDark() ? 1 : 0 },
    },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec2 uRes, uOrigin; uniform float uTime, uGrow, uBeam, uSpread, uTilt, uHover, uHoverK, uBurst, uDark;
      vec3 band(float t) {
        vec3 c0 = vec3(0.62,0.88,0.96), c1 = vec3(0.33,0.78,0.92), c2 = vec3(0.86,0.36,0.70), c3 = vec3(1.0,0.42,0.60), c4 = vec3(1.0,0.62,0.36), c5 = vec3(1.0,0.83,0.50), c6 = vec3(1.0,0.97,0.9);
        if (t < 0.16) return mix(c0, c1, t / 0.16);
        if (t < 0.36) return mix(c1, c2, (t - 0.16) / 0.2);
        if (t < 0.52) return mix(c2, c3, (t - 0.36) / 0.16);
        if (t < 0.7)  return mix(c3, c4, (t - 0.52) / 0.18);
        if (t < 0.88) return mix(c4, c5, (t - 0.7) / 0.18);
        return mix(c5, c6, (t - 0.88) / 0.12);
      }
      void main(){
        vec2 p = gl_FragCoord.xy;
        vec2 uv = p / uRes;
        // Mist ground: flat studio grey, a touch lighter in the middle.
        float glow = smoothstep(1.1, 0.1, length((uv - vec2(0.45,0.55)) * vec2(1.0, 1.4)));
        vec3 col = mix(mix(vec3(0.745,0.757,0.776), vec3(0.80,0.81,0.825), glow), mix(vec3(0.035,0.04,0.05), vec3(0.085,0.09,0.11), glow), uDark);
        vec2 d = p - uOrigin;
        float r = length(d);
        float diag = length(uRes);
        // Incoming white beam from the left edge.
        if (d.x < 0.0) {
          float y = d.y - d.x * 0.06;
          float core = exp(-pow(y / 1.6, 2.0)) + 0.35 * exp(-pow(y / 9.0, 2.0));
          float reach = smoothstep(-uRes.x * (0.05 + uBeam), -uRes.x * (uBeam - 0.02), d.x);
          col = mix(col, vec3(1.0), clamp(core * reach * uBeam, 0.0, 1.0) * 0.9);
        }
        // Spectrum fan to the right.
        float spread = uSpread * (0.12 + 0.88 * uGrow);
        float a = atan(d.y, d.x) - uTilt;
        float t = (a / spread) * 0.5 + 0.5;
        t += 0.012 * sin(r * 0.006 - uTime * 0.6);
        float across = smoothstep(0.0, 0.1, t) * smoothstep(1.0, 0.86, t);
        float reachF = smoothstep(diag * (uGrow * 1.1), diag * (uGrow * 1.1) - 140.0, r);
        float near = smoothstep(0.0, 70.0, r);
        float dense = mix(0.5, 1.0, smoothstep(0.0, uRes.x * 0.55, r));
        float rays = 0.97 + 0.03 * sin(a * 90.0 + uTime * 0.4) * sin(a * 37.0 - uTime * 0.3);
        float alpha = across * reachF * dense * rays * step(0.0, d.x + 40.0) * (t > 0.0 && t < 1.0 ? 1.0 : 0.0);
        vec3 c = band(clamp(t, 0.0, 1.0));
        float hb = exp(-pow((t - uHover) / 0.085, 2.0)) * uHoverK;
        c = mix(c, min(c * 1.12 + 0.06, vec3(1.0)), hb);
        alpha *= 1.0 - 0.38 * uHoverK * (1.0 - hb);
        // A hot white core where the light leaves the crystal.
        float coreW = exp(-r / 90.0) * smoothstep(1.0, 0.2, abs(t - 0.5) * 2.0) * uGrow;
        col = mix(col, c, clamp(alpha * 0.95, 0.0, 1.0) * near);
        col = mix(col, vec3(1.0), clamp(coreW * 0.85, 0.0, 1.0));
        col = mix(col, vec3(1.0), uBurst);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), back);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -10;
  scene.add(backdrop);

  // The crystal.
  const gem = new THREE.Group();
  const body = new THREE.Mesh(
    crystalGeometry('refract-hero', { sides: 6, length: 2.1, radius: 0.46, tip: 0.55, chunky: false }),
    gemMaterial(GEM_TINT.clear, { clear: true }),
  );
  gem.add(body);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.25 }));
  glow.scale.setScalar(3.2);
  glow.renderOrder = -1;
  gem.add(glow);
  scene.add(gem);
  const key = new THREE.DirectionalLight('#ffffff', 1.2);
  key.position.set(-4, 6, 6);
  scene.add(key);
  const sparkles = new Sparkles(6, () => [body], 1.4);
  scene.add(sparkles.group);

  let w = 1, h = 1;
  const halfH = Math.tan(THREE.MathUtils.degToRad(15)) * camera.position.z;
  const resize = () => {
    w = canvas.clientWidth || window.innerWidth; h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    back.uniforms.uRes.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
  };
  resize();
  window.addEventListener('resize', resize);

  // Screen anchors (fractions of the viewport, y from the top) for the dormant and the opened crystal.
  const anchors = () => {
    const portrait = w / h < 0.9;
    return portrait
      ? { idle: [0.5, 0.4], open: [0.2, 0.3], spread: 0.5, scaleIdle: 0.95, scaleOpen: 0.62 }
      : { idle: [0.5, 0.46], open: [0.27, 0.4], spread: 0.58, scaleIdle: 1.15, scaleOpen: 0.82 };
  };

  let state: 'idle' | 'waking' | 'open' = opts.revealed ? 'open' : 'idle';
  let wokeAt = opts.revealed ? -100 : Infinity;
  let revealedSent = opts.revealed;
  let hover: BandId | null = null, hoverK = 0;
  let running = true;
  const clock = new THREE.Clock();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => { pointer.x = e.clientX / window.innerWidth - 0.5; pointer.y = e.clientY / window.innerHeight - 0.5; }, { passive: true });

  const proj = new THREE.Vector3();
  let lastT = 0;
  const frame = () => {
    const t = clock.getElapsedTime();
    const dt = Math.min(t - lastT, 0.1);
    lastT = t;
    const still = opts.reduced;
    const k = state === 'idle' ? -1 : t - wokeAt; // seconds since the click
    const tremble = state === 'idle' ? 0 : clamp01(k / WAKE.tremble) * (k < WAKE.release ? 1 : 0);
    const slide = state === 'idle' ? 0 : easeBack((k - WAKE.release) / WAKE.slide);
    const grow = state === 'idle' ? 0 : easeOut((k - WAKE.release) / WAKE.fan);
    const beam = state === 'idle' ? 0 : easeOut((k - 0.35) / 0.55);
    const flash = state === 'idle' ? 0 : Math.max(0, 1 - Math.abs(k - WAKE.release) / 0.12) * 0.55;
    if (state === 'waking' && k > WAKE.reveal && !revealedSent) { revealedSent = true; state = 'open'; opts.onRevealed(); }

    const A = anchors();
    const fx = lerp(A.idle[0], A.open[0], slide), fy = lerp(A.idle[1], A.open[1], slide);
    const halfW = halfH * camera.aspect;
    pointer.sx += (pointer.x - pointer.sx) * 0.05; pointer.sy += (pointer.y - pointer.sy) * 0.05;
    const bob = still ? 0 : Math.sin(t * 1.1) * 0.08;
    const shake = tremble * tremble * 0.07;
    gem.position.set((fx * 2 - 1) * halfW + Math.sin(t * 71) * shake, (1 - fy * 2) * halfH + bob + Math.cos(t * 63) * shake, 0);
    const sc = lerp(A.scaleIdle, A.scaleOpen, slide) * (1 + tremble * 0.06 + flash * 0.25);
    gem.scale.setScalar(sc);
    body.rotation.set(
      0.35 + pointer.sy * 0.3 + Math.sin(t * 50) * shake * 2,
      (still ? 0.6 : t * 0.35) + tremble * k * 4 + pointer.sx * 0.5,
      -0.42 + Math.cos(t * 57) * shake * 2,
    );
    (glow.material as THREE.SpriteMaterial).opacity = 0.22 + tremble * 0.5 + flash;
    sparkles.update(t, tremble * 0.6 + flash);

    // Fan origin = the crystal's screen position.
    gem.updateMatrixWorld();
    proj.copy(gem.position).project(camera);
    const ox = (proj.x * 0.5 + 0.5) * w, oy = (proj.y * 0.5 + 0.5) * h;
    const pr = renderer.getPixelRatio();
    back.uniforms.uOrigin.value.set(ox * pr, oy * pr);
    back.uniforms.uTime.value = t;
    back.uniforms.uDark.value += ((isDark() ? 1 : 0) - back.uniforms.uDark.value) * 0.12;
    back.uniforms.uGrow.value = grow;
    back.uniforms.uBeam.value = beam;
    back.uniforms.uSpread.value = A.spread;
    back.uniforms.uBurst.value = flash * 0.35;
    hoverK += ((hover ? 1 : 0) - hoverK) * Math.min(1, dt * 10);
    if (hover) back.uniforms.uHover.value = BANDS.find((b) => b.id === hover)!.t;
    back.uniforms.uHoverK.value = hoverK;

    if (grow > 0.55) {
      const tilt = back.uniforms.uTilt.value as number;
      const angle = {} as Record<BandId, number>;
      BANDS.forEach((b) => { angle[b.id] = tilt + (b.t - 0.5) * 2 * A.spread; });
      opts.onLayout({ x: ox, y: h - oy, angle, reach: w - ox, open: clamp01((grow - 0.55) / 0.45) });
    } else opts.onLayout(null);

    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(() => { if (running) frame(); });

  return {
    get awake() { return state !== 'idle'; },
    awaken() { if (state !== 'idle') return; state = 'waking'; wokeAt = clock.getElapsedTime() - (opts.reduced ? 10 : 0); },
    skip() { if (state === 'open') return; state = 'waking'; wokeAt = clock.getElapsedTime() - 10; },
    replay() { state = 'idle'; wokeAt = Infinity; revealedSent = false; },
    setHover(id) { hover = id; },
    setRunning(on) { running = on; },
  };
}
