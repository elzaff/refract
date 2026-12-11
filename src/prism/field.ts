// Projects as crystals thrown onto the ground. Each gem's screen spot is reported so the page can lay real links over it.
import * as THREE from 'three';
import { crystalGeometry, crystalShape, gemMaterial, GEM_TINT, glowTexture, rng, Sparkles, studioEnvironment, type DimensionId } from './gem';

export interface FieldItem { id: string; dim: DimensionId; dims: DimensionId[]; featured: boolean }
export interface GemSpot { id: string; x: number; y: number; r: number; on: boolean }

interface Options { mobile: boolean; reduced: boolean; onLayout: (spots: GemSpot[]) => void }

export interface GemField {
  /** Throw every crystal onto the ground again. */
  enter(): void;
  setHover(id: string | null): void;
  setFilter(dim: DimensionId | 'all'): void;
  setRunning(on: boolean): void;
}

interface Gem {
  item: FieldItem; group: THREE.Group; mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial;
  pool: THREE.Mesh; shadow: THREE.Mesh; tint: THREE.Color;
  home: THREE.Vector3; rest: THREE.Euler; from: THREE.Vector3; spinIn: THREE.Vector3;
  len: number; rad: number; lift: number; size: number; delay: number; glow: number; s: number; v: number;
}

const ease = (k: number) => 1 - Math.pow(1 - k, 2);

export function createField(canvas: HTMLCanvasElement, items: FieldItem[], opts: Options): GemField {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  // Light and dark studio; the frame loop eases between them when the theme flips.
  const BG = { light: new THREE.Color('#d9dcdf'), dark: new THREE.Color('#0d0f13') };
  const FLOOR = { light: new THREE.Color('#e9ebed'), dark: new THREE.Color('#14171d') };
  const theme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const bg = BG[theme()].clone();
  scene.background = bg;
  const fog = new THREE.Fog(bg.clone(), 16, 34);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

  // The ground: a soft studio floor that fades into the backdrop.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: FLOOR[theme()].clone() }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const key = new THREE.DirectionalLight('#ffffff', 1.3);
  key.position.set(-4, 8, 5);
  scene.add(key, new THREE.AmbientLight('#ffffff', 0.4));

  const glowTex = glowTexture();
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d')!; const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(35,38,45,0.55)'); r.addColorStop(1, 'rgba(35,38,45,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const flat = (map: THREE.Texture, color: string, additive: boolean) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0 }));
    m.rotation.x = -Math.PI / 2;
    return m;
  };

  const gems: Gem[] = items.map((item, i) => {
    const r = rng(item.id + ':rest');
    const shape = crystalShape(item.id, item.featured ? 1 : 0.82);
    const mat = gemMaterial(GEM_TINT[item.dim]);
    mat.emissive = new THREE.Color(GEM_TINT[item.dim]);
    mat.emissiveIntensity = 0;
    const mesh = new THREE.Mesh(crystalGeometry(item.id, shape), mat);
    // Lying on its side, some propped up on a neighbour stone.
    const prop = r() < 0.35 ? 0.35 + r() * 0.35 : 0;
    const rest = new THREE.Euler(r() * 0.4, r() * Math.PI * 2, Math.PI / 2 - prop, 'YXZ');
    const group = new THREE.Group();
    group.add(mesh);
    const shadow = flat(shadowTex, '#ffffff', false);
    shadow.scale.set(shape.length * 1.1, shape.length * 0.7, 1);
    const pool = flat(glowTex, GEM_TINT[item.dim], true);
    pool.scale.setScalar(shape.length * 2.4);
    scene.add(group, shadow, pool);
    return {
      item, group, mesh, mat, pool, shadow, tint: new THREE.Color(GEM_TINT[item.dim]),
      home: new THREE.Vector3(), rest, from: new THREE.Vector3(), spinIn: new THREE.Vector3((r() - 0.5) * 14, (r() - 0.5) * 10, (r() - 0.5) * 14),
      len: shape.length, rad: shape.radius,
      lift: shape.radius * 0.95 + prop * shape.length * 0.22, size: 1, delay: 0, glow: 0, s: 1, v: 0,
    };
  });
  const sparkles = new Sparkles(opts.mobile ? 6 : 10, () => gems.filter((g) => g.s > 0.8).map((g) => g.mesh), 2.2);
  scene.add(sparkles.group);

  let w = 1, h = 1;
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const onGround = (nx: number, ny: number, out: THREE.Vector3) => {
    ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
    return ray.ray.intersectPlane(ground, out) ?? out.set(0, 0, 0);
  };
  const layout = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    camera.position.set(0, aspect < 1 ? 15 : 11, aspect < 1 ? 9 : 10);
    camera.lookAt(0, 0, aspect < 1 ? -0.5 : 0);
    camera.updateProjectionMatrix();
    const cols = aspect > 1.5 ? 5 : aspect > 1 ? 4 : 3;
    const rows = Math.ceil(gems.length / cols);
    gems.forEach((g, i) => {
      const r = rng(g.item.id + ':pos');
      const row = Math.floor(i / cols), col = i % cols;
      // Scatter in screen space, so perspective spreads the near ones and packs the far ones.
      const nx = -0.78 + (1.56 * (col + 0.5 + (row % 2 ? 0.25 : -0.25) + (r() - 0.5) * 0.4)) / cols;
      const ny = (aspect < 1 ? 0.3 : 0.42) - ((aspect < 1 ? 1.15 : 1.3) * (row + 0.5 + (r() - 0.5) * 0.3)) / rows;
      onGround(Math.max(-0.88, Math.min(0.88, nx)), ny, g.home);
      const depth = camera.position.distanceTo(g.home);
      g.size = Math.min(1.25, (depth / 14) * (aspect < 1 ? Math.max(0.42, aspect * 1.05) : 1.05));
      g.from.set(g.home.x * 0.4 + (r() - 0.5) * 4, 9 + r() * 3, camera.position.z + 2);
      g.delay = 0.1 + i * 0.07;
    });
    spread(aspect < 1 ? 0.3 : 0.42);
    for (const g of gems) {
      g.home.y = g.lift * g.size;
      g.shadow.position.set(g.home.x, 0.01, g.home.z);
      g.pool.position.set(g.home.x, 0.02, g.home.z);
    }
  };
  /**
   * Push gems apart on the ground until none touch. Each gem is three discs along its long axis;
   * homes stay inside the visible floor below the title. If they cannot all fit, shrink and retry.
   */
  const spread = (top: number) => {
    const ndc = new THREE.Vector3(), d = new THREE.Vector2();
    const axes = gems.map((g) => { const v = new THREE.Vector3(0, 1, 0).applyEuler(g.rest); const a = new THREE.Vector2(v.x, v.z); return a.lengthSq() > 1e-4 ? a.normalize() : a.set(1, 0); });
    const keepInView = (g: Gem) => {
      ndc.set(g.home.x, 0, g.home.z).project(camera);
      const cx = Math.max(-0.9, Math.min(0.9, ndc.x)), cy = Math.max(-0.9, Math.min(top, ndc.y));
      if (cx !== ndc.x || cy !== ndc.y) onGround(cx, cy, g.home);
    };
    for (let attempt = 0; attempt < 6; attempt++) {
      let clear = false;
      for (let it = 0; it < 120 && !clear; it++) {
        clear = true;
        for (let i = 0; i < gems.length; i++) for (let j = i + 1; j < gems.length; j++) {
          const A = gems[i], B = gems[j];
          const ra = A.rad * A.size * 1.1, rb = B.rad * B.size * 1.1, min = ra + rb + 0.12;
          let best = Infinity, bx = 0, bz = 0;
          for (const sa of [-1, 0, 1]) for (const sb of [-1, 0, 1]) {
            const ax = A.home.x + axes[i].x * sa * A.len * A.size * 0.36, az = A.home.z + axes[i].y * sa * A.len * A.size * 0.36;
            const bx2 = B.home.x + axes[j].x * sb * B.len * B.size * 0.36, bz2 = B.home.z + axes[j].y * sb * B.len * B.size * 0.36;
            const dd = Math.hypot(bx2 - ax, bz2 - az);
            if (dd < best) { best = dd; bx = bx2 - ax; bz = bz2 - az; }
          }
          if (best >= min) continue;
          clear = false;
          d.set(bx, bz);
          if (d.lengthSq() < 1e-6) d.set(Math.cos(i + j), Math.sin(i + j));
          d.normalize().multiplyScalar((min - best) * 0.52);
          A.home.x -= d.x; A.home.z -= d.y; B.home.x += d.x; B.home.z += d.y;
        }
        gems.forEach(keepInView);
      }
      if (clear) return;
      gems.forEach((g) => { g.size *= 0.92; });
    }
  };
  layout();
  window.addEventListener('resize', layout);

  let hover: string | null = null;
  let filter: DimensionId | 'all' = 'all';
  let thrownAt = -100;
  let running = false;
  const clock = new THREE.Clock();
  let lastT = 0;
  const v3 = new THREE.Vector3();

  const frame = () => {
    const t = clock.getElapsedTime();
    const dt = Math.min(t - lastT, 0.05); lastT = t;
    const still = opts.reduced;
    const spots: GemSpot[] = [];
    for (const g of gems) {
      const on = filter === 'all' || g.item.dims.includes(filter);
      const isHover = hover === g.item.id;
      const fly = still ? 1 : (t - thrownAt - g.delay) / 0.75;
      const k = Math.min(1, Math.max(0, fly));
      // Thrown in on an arc, tumbling, then a couple of small bounces.
      if (k < 1) {
        g.group.visible = fly > 0;
        const e = ease(k);
        g.group.position.lerpVectors(g.from, g.home, e);
        g.group.position.y += Math.sin(k * Math.PI) * 2.2;
        g.mesh.rotation.set(g.rest.x + g.spinIn.x * (1 - e), g.rest.y + g.spinIn.y * (1 - e), g.rest.z + g.spinIn.z * (1 - e), 'YXZ');
      } else {
        g.group.visible = true;
        const after = t - thrownAt - g.delay - 0.75;
        const bounce = still || after > 0.9 ? 0 : Math.abs(Math.sin(after * 9)) * 0.45 * Math.pow(1 - after / 0.9, 2);
        const target = (on ? 1 : 0.7) * (isHover ? 1.12 : 1);
        g.v += ((target - g.s) * 160 - g.v * 12) * dt; g.s += g.v * dt;
        g.group.position.set(g.home.x, g.home.y * (g.s) + bounce + (isHover ? 0.35 : 0) * g.s, g.home.z);
        g.mesh.rotation.copy(g.rest);
        if (isHover && !still) g.mesh.rotation.y += Math.sin(t * 2.4) * 0.12;
      }
      g.group.scale.setScalar(g.size * (k < 1 ? 1 : g.s));
      g.glow += ((isHover ? 1 : on ? 0.12 : 0) - g.glow) * Math.min(1, dt * 8);
      g.mat.emissiveIntensity = g.glow * 0.55;
      const landed = k >= 1 ? 1 : k * k;
      (g.shadow.material as THREE.MeshBasicMaterial).opacity = landed * (on ? 0.9 : 0.4);
      (g.pool.material as THREE.MeshBasicMaterial).opacity = landed * (0.12 + g.glow * 0.7) * (on ? 1 : 0.3);
      g.shadow.scale.set(g.size * 2, g.size * 1.2, 1);
      g.pool.scale.setScalar(g.size * (3.2 + g.glow * 1.4));
      g.group.updateMatrixWorld();
      v3.copy(g.home).project(camera);
      const dist = camera.position.distanceTo(g.home);
      const rad = ((g.mesh.geometry.boundingSphere?.radius ?? 1) * g.size / (dist * Math.tan(THREE.MathUtils.degToRad(17)))) * (h / 2) * 0.7;
      spots.push({ id: g.item.id, x: (v3.x * 0.5 + 0.5) * w, y: (0.5 - v3.y * 0.5) * h, r: Math.max(26, rad), on });
    }
    if (!still) sparkles.update(t, hover ? 0.35 : 0);
    opts.onLayout(spots);
    const th = theme();
    bg.lerp(BG[th], 0.12); fog.color.copy(bg); (floor.material as THREE.MeshBasicMaterial).color.lerp(FLOOR[th], 0.12);
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(() => { if (running) frame(); });

  return {
    enter() { thrownAt = clock.getElapsedTime(); },
    setHover(id) { hover = id; },
    setFilter(dim) { filter = dim; },
    setRunning(on) { running = on; if (on) layout(); },
  };
}
