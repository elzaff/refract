// Shared gem kit: procedural crystals, their glass, the studio they reflect, and star sparkles.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

export type DimensionId = 'ai' | 'research' | 'product' | 'systems';

/** Saturated gem tints per wavelength (the page keeps the pale tints; the gems carry the jewel tone). */
export const GEM_TINT: Record<DimensionId | 'clear', string> = {
  ai: '#5fb4ec',
  research: '#ff6fa3',
  product: '#ffa04f',
  systems: '#c46ad8',
  clear: '#cfe9f5',
};

export function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export interface CrystalShape { sides: number; length: number; radius: number; tip: number; chunky: boolean }

export function crystalShape(seed: string, size = 1): CrystalShape {
  const r = rng(seed);
  const chunky = r() < 0.15;
  return {
    sides: 5 + Math.floor(r() * 4),
    length: (chunky ? 1.5 + r() * 0.4 : 1.9 + r() * 1.1) * size,
    radius: (chunky ? 0.5 + r() * 0.15 : 0.32 + r() * 0.12) * size,
    tip: (chunky ? 0.3 : 0.35 + r() * 0.3) * size,
    chunky,
  };
}

/** A double-terminated crystal: an irregular prism body with faceted points, built as a convex hull. */
export function crystalGeometry(seed: string, shape = crystalShape(seed)) {
  const r = rng(seed + ':g');
  const { sides, length, radius, tip, chunky } = shape;
  const h = length / 2 - tip;
  const pts: THREE.Vector3[] = [];
  const twist = r() * Math.PI;
  const ring = (y: number, scale: number, rot: number) => {
    for (let i = 0; i < sides; i++) {
      const a = twist + rot + (i / sides) * Math.PI * 2 + (r() - 0.5) * 0.35;
      const rr = radius * scale * (0.82 + r() * 0.3);
      pts.push(new THREE.Vector3(Math.cos(a) * rr, y + (r() - 0.5) * tip * 0.35, Math.sin(a) * rr));
    }
  };
  ring(h, 1, 0);
  ring(-h, 1, 0.04);
  if (chunky) ring(0, 1.12, 0.3);
  // Points: a short chisel ridge rather than a needle, like a cut crystal.
  const point = (s: number) => {
    const y = s * (h + tip);
    const dx = (r() - 0.5) * radius * 0.5, dz = (r() - 0.5) * radius * 0.5;
    pts.push(new THREE.Vector3(dx, y, dz), new THREE.Vector3(dx + radius * 0.22, y - s * tip * 0.18, dz - radius * 0.1));
    ring(s * (h + tip * 0.45), 0.55, 0.5);
  };
  point(1);
  point(-1);
  const geo = new ConvexGeometry(pts);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export function gemMaterial(tint: string, opts: { clear?: boolean } = {}) {
  const c = new THREE.Color(tint);
  return new THREE.MeshPhysicalMaterial({
    color: opts.clear ? new THREE.Color('#ffffff') : c.clone().lerp(new THREE.Color('#ffffff'), 0.5),
    metalness: 0, roughness: 0.03, transmission: 1, thickness: opts.clear ? 1.4 : 1.1, ior: 2.0,
    dispersion: opts.clear ? 5 : 2.5,
    attenuationColor: opts.clear ? new THREE.Color('#bfeaf7') : c, attenuationDistance: opts.clear ? 2.2 : 1.5,
    iridescence: opts.clear ? 1 : 0.35, iridescenceIOR: 1.3, iridescenceThicknessRange: [180, 520],
    clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, envMapIntensity: 1.5,
    flatShading: true, side: THREE.DoubleSide,
  });
}

/** Studio the gems reflect: softboxes plus dark flags, so every facet catches a different value. */
export function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 lo = vec3(0.22,0.23,0.26), mid = vec3(0.6,0.62,0.65), hi = vec3(0.75,0.77,0.8); gl_FragColor = vec4(h < 0.0 ? mix(mid, lo, clamp(-h*2.5,0.0,1.0)) : mix(mid, hi, clamp(h*1.6,0.0,1.0)), 1.0); }',
  })));
  const box = (w: number, h: number, color: string, k: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m);
  };
  box(3, 1, '#ffffff', 3, [-5, 6, 3]);
  box(9, 0.4, '#ffffff', 2.4, [0, 8, -4]);
  box(1.2, 6, '#f4fbff', 2.2, [7, 2, -2]);
  box(2, 2, '#ffe6f2', 2, [3, -2, 7]);
  // Coloured cards, so facets flash the spectrum like a cut stone.
  box(2.2, 3, '#6fe0f5', 2.6, [6, -1, 4]);
  box(2.2, 3, '#ff7eb6', 2.6, [-6, -1, 5]);
  box(3, 1.2, '#ffb26b', 2.4, [0, -6, 4]);
  box(1.4, 2.4, '#c58bff', 2.2, [-3, 4, -6]);
  box(3, 8, '#15161a', 1, [-7, 0.5, -3]);
  box(4, 7, '#15161a', 1, [4, 0.5, 7]);
  box(10, 1.2, '#22252b', 1, [0, -0.6, -8]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.02).texture;
  pmrem.dispose();
  return tex;
}

function canvasTexture(draw: (g: CanvasRenderingContext2D, s: number) => void, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * A photographic glint: hot core, bloom, long thin streaks that fade out, faint diagonal spikes
 * and a slight spectral fringe, drawn additively like a highlight caught by a lens.
 */
export const glintTexture = () => canvasTexture((g, s) => {
  const m = s / 2;
  g.globalCompositeOperation = 'lighter';
  const radial = (r: number, stops: [number, string][]) => {
    const gr = g.createRadialGradient(m, m, 0, m, m, r);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
  };
  radial(m * 0.55, [[0, 'rgba(255,255,255,0.55)'], [0.4, 'rgba(210,235,255,0.12)'], [1, 'rgba(255,255,255,0)']]); // bloom
  // Thin spectral ring, very faint.
  const ring = g.createRadialGradient(m, m, m * 0.16, m, m, m * 0.26);
  ring.addColorStop(0, 'rgba(120,220,255,0)'); ring.addColorStop(0.35, 'rgba(120,220,255,0.10)');
  ring.addColorStop(0.6, 'rgba(255,120,200,0.09)'); ring.addColorStop(0.85, 'rgba(255,190,110,0.08)'); ring.addColorStop(1, 'rgba(255,190,110,0)');
  g.fillStyle = ring; g.fillRect(0, 0, s, s);
  // Streaks: blurred, tapering lines.
  const streak = (angle: number, len: number, width: number, alpha: number) => {
    g.save(); g.translate(m, m); g.rotate(angle);
    for (const [wk, ak] of [[3, 0.18], [1.4, 0.45], [0.5, 1]] as const) {
      const lg = g.createLinearGradient(-len, 0, len, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.42, `rgba(255,255,255,${alpha * ak * 0.6})`);
      lg.addColorStop(0.5, `rgba(255,255,255,${alpha * ak})`); lg.addColorStop(0.58, `rgba(255,255,255,${alpha * ak * 0.6})`); lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg;
      g.beginPath(); g.ellipse(0, 0, len, width * wk, 0, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  };
  streak(0, m * 0.98, s * 0.006, 0.95);
  streak(Math.PI / 2, m * 0.82, s * 0.006, 0.85);
  streak(Math.PI / 4, m * 0.36, s * 0.004, 0.35);
  streak(-Math.PI / 4, m * 0.36, s * 0.004, 0.35);
  radial(m * 0.09, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]); // hot core
}, 256);

export const glowTexture = () => canvasTexture((g, s) => {
  const m = s / 2;
  const r = g.createRadialGradient(m, m, 0, m, m, m);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, s, s);
});

/** A small pool of star sparkles that pop on random facet corners of the given meshes. */
export class Sparkles {
  readonly group = new THREE.Group();
  private stars: { s: THREE.Sprite; t0: number; dur: number; size: number; spin: number; host: THREE.Mesh | null; local: THREE.Vector3 }[] = [];
  private tmp = new THREE.Vector3();
  constructor(count: number, private hosts: () => THREE.Mesh[], private rate = 1) {
    const tex = glintTexture();
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false }));
      s.renderOrder = 10;
      this.group.add(s);
      this.stars.push({ s, t0: -10 - i, dur: 0.9, size: 0.4, spin: 1, host: null, local: new THREE.Vector3() });
    }
  }
  update(t: number, boost = 0) {
    for (const st of this.stars) {
      let k = (t - st.t0) / st.dur;
      if (k > 1 || k < 0) {
        if (Math.random() > (0.012 + boost * 0.2) * this.rate) { st.s.visible = false; continue; }
        const hs = this.hosts().filter((h) => h.visible && h.scale.x > 0.2);
        if (!hs.length) continue;
        st.host = hs[Math.floor(Math.random() * hs.length)];
        const pos = st.host.geometry.attributes.position as THREE.BufferAttribute;
        st.local.fromBufferAttribute(pos, Math.floor(Math.random() * pos.count));
        st.t0 = t; st.dur = 0.7 + Math.random() * 0.8; st.spin = (Math.random() - 0.5) * 0.5;
        st.size = (0.9 + Math.random() * 0.9) * (st.host.geometry.boundingSphere?.radius ?? 1) * st.host.getWorldScale(this.tmp).x;
        k = 0;
      }
      if (!st.host) continue;
      st.s.visible = true;
      this.tmp.copy(st.local).applyMatrix4(st.host.matrixWorld);
      st.s.position.copy(this.tmp);
      // Fast flare, slow fade, like a highlight sliding across a facet.
      const pop = k < 0.12 ? k / 0.12 : Math.pow(1 - (k - 0.12) / 0.88, 1.8);
      const mat = st.s.material as THREE.SpriteMaterial;
      st.s.scale.setScalar(Math.max(0.0001, st.size * (0.35 + 0.65 * pop)));
      mat.opacity = pop;
      mat.rotation = st.spin * k + 0.08;
    }
  }
}
