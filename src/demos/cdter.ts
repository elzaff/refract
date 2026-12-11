// CD-TER in 3D: the real BioEmu ensemble for UniProt P62593 (40 conformers from the project repo),
// its ligand CBT docking into the site, and the per-frame pocket scores the method works from.
// Three.js renders off-screen; the 2D canvas composites it and draws the labels.
import * as THREE from 'three';
import { type DemoFactory, lerp, smooth, clamp, text, result, data, MONO } from './kit';
import { THEMES } from '../lib/themes';

type Cd = { ss: string; frames: number[][][]; pocket: number[][]; score: ({ prob: number; sas: number; vina: number } | null)[]; ligand: { el: string[]; xyz: number[][]; bonds: number[][] } };
const SS_COL: Record<string, string> = { H: '#ff6fae', E: '#ffd166', C: '#5ec8d4' };
const EL_COL: Record<string, string> = { C: '#d9d4cc', N: '#5b8cff', Cl: '#5fd068', O: '#ff5d5d' };

const make: DemoFactory = (p) => {
  const pal = THEMES['cd-ter'];
  const corr = result(p, /pocket volume/), pose = result(p, /pose error/);
  let R: THREE.WebGLRenderer | null = null, scene: THREE.Scene, cam: THREE.PerspectiveCamera, tube: THREE.Mesh, lig: THREE.Group, pocket: THREE.Mesh;
  let ext: THREE.Vector3[] = [], cols: THREE.Color[] = [];
  const v = new THREE.Vector3();

  const setup = (D: Cd) => {
    R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(32, 1, 1, 1000);
    scene.add(new THREE.HemisphereLight('#bfefff', '#1a2b33', 1.6));
    const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(40, 60, 80); scene.add(key);
    tube = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.05 }));
    scene.add(tube);
    pocket = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: pal.c, transparent: true, opacity: 0.18, depthWrite: false }));
    scene.add(pocket);
    lig = new THREE.Group();
    const L = D.ligand, sph = new THREE.SphereGeometry(1, 16, 12), cyl = new THREE.CylinderGeometry(0.18, 0.18, 1, 8);
    L.xyz.forEach((q, i) => { const m = new THREE.Mesh(sph, new THREE.MeshStandardMaterial({ color: EL_COL[L.el[i]] ?? '#ccc', roughness: 0.3, emissive: '#331a26' })); m.scale.setScalar(L.el[i] === 'Cl' ? 0.62 : 0.42); m.position.set(q[0], q[1], q[2]); lig.add(m); });
    const bm = new THREE.MeshStandardMaterial({ color: '#cfc8bd', roughness: 0.4 });
    L.bonds.forEach(([a, b]) => { const A = new THREE.Vector3(...L.xyz[a]), B = new THREE.Vector3(...L.xyz[b]); const m = new THREE.Mesh(cyl, bm); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(1, A.distanceTo(B), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); lig.add(m); });
    scene.add(lig);
    // the unfolded start: residues strung out along a loose helix, for the folding intro
    ext = D.frames[0].map((_, i) => new THREE.Vector3((i - 131) * 0.9, Math.sin(i * 0.35) * 6, Math.cos(i * 0.35) * 6));
    cols = D.ss.split('').map((s) => new THREE.Color(SS_COL[s] ?? SS_COL.C));
  };

  const build = (pts: THREE.Vector3[]) => {
    const curve = new THREE.CatmullRomCurve3(pts), seg = pts.length * 3, geo = new THREE.TubeGeometry(curve, seg, 0.85, 7, false);
    const n = geo.attributes.position.count, c = new Float32Array(n * 3), ring = 8;
    for (let i = 0; i < n; i++) { const s = Math.min(pts.length - 1, Math.floor(((i / ring) / (seg + 1)) * pts.length)); c[i * 3] = cols[s].r; c[i * 3 + 1] = cols[s].g; c[i * 3 + 2] = cols[s].b; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    tube.geometry.dispose(); tube.geometry = geo;
  };

  return {
    pal,
    ctl: { kind: 'slider', label: 'Conformer', lo: '1', hi: '40' },
    hint: 'Scrub the 40 real BioEmu conformers: the pocket breathes, and the per-frame site probability and Vina score change with it.',
    frame(f) {
      const { g, W, H, t, k } = f, narrow = W / H < 1.5;
      const D = data<Cd>('cdter');
      text(f, 'BioEmu ensemble · UniProt P62593', W * 0.04, H * 0.09, { size: 15, color: pal.ink, weight: 600 });
      if (!D) return;
      if (!R) setup(D);
      // frame selection: the control, plus a slow drift so the protein keeps breathing
      const F = D.frames.length - 1, fx = clamp(k * F + Math.sin(t * 0.6) * 0.6, 0, F), f0 = Math.floor(fx), f1 = Math.min(F, f0 + 1), w = fx - f0;
      const fold = smooth(clamp((t - 0.3) / 2.6));
      const pts = D.frames[f0].map((a, i) => {
        const b = D.frames[f1][i]; v.set(lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w));
        const kk = smooth(clamp(fold * 1.6 - (i / 263) * 0.6));
        return ext[i].clone().lerp(v, kk);
      });
      build(pts);
      const pc = D.pocket[f0], sc = D.score[Math.round(fx)];
      pocket.position.set(pc[0], pc[1], pc[2]); pocket.scale.setScalar(sc ? 2.2 + sc.sas / 40 : 1.6);
      (pocket.material as THREE.MeshBasicMaterial).opacity = (sc ? 0.16 + 0.1 * Math.sin(t * 3) : 0.05) * fold;
      // docking: approach, settle, hold, leave
      const cyc = ((t - 3) / 6.5) % 1, tgt = new THREE.Vector3(pc[0], pc[1], pc[2]);
      const away = tgt.clone().add(new THREE.Vector3(28, 16, 22));
      const app = smooth(clamp(cyc / 0.45)), out = smooth(clamp((cyc - 0.9) / 0.1));
      lig.position.copy(away).lerp(tgt, app).lerp(away, out);
      lig.rotation.set(t * 1.3 * (1 - app) + 0.4, t * 0.9 * (1 - app) + 1.1, 0.2);
      lig.visible = t > 3;
      lig.children.forEach((m) => { const mat = (m as THREE.Mesh).material as THREE.MeshStandardMaterial; if (mat.emissive) mat.emissive.set(app > 0.98 && out < 0.02 ? (Math.sin(t * 8) > 0 ? '#5a2440' : '#2a1220') : '#1a0d14'); });
      // camera orbit
      const ang = t * 0.18, dist = 118;
      cam.position.set(Math.sin(ang) * dist, 18, Math.cos(ang) * dist); cam.lookAt(0, 0, 0);
      // render into the 2D canvas region
      const s = g.getTransform().a, rx = narrow ? W * 0.02 : W * 0.02, ry = narrow ? H * 0.17 : H * 0.12, rw = narrow ? W * 0.96 : W * 0.62, rh = narrow ? H * 0.64 : H * 0.84;
      const pw = Math.max(2, Math.round(rw * s)), ph = Math.max(2, Math.round(rh * s));
      if (R!.domElement.width !== pw || R!.domElement.height !== ph) { R!.setSize(pw, ph, false); cam.aspect = pw / ph; cam.updateProjectionMatrix(); }
      R!.render(scene, cam);
      g.drawImage(R!.domElement, rx, ry, rw, rh);
      // per-frame readout from the project's pocket table
      const lx = W * 0.67, ly = H * 0.24;
      if (narrow) text(f, sc ? `conformer ${Math.round(fx) + 1}/40 · p ${sc.prob.toFixed(2)} · ${sc.vina.toFixed(1)} kcal/mol` : `conformer ${Math.round(fx) + 1}/40 · site not detected`, W * 0.04, H * 0.145, { size: 11, color: pal.mute, font: MONO });
      else {
      text(f, `Conformer ${Math.round(fx) + 1} / 40`, lx, ly, { size: 13, color: pal.ink, weight: 600 });
      const rows: [string, string][] = sc ? [['site probability', sc.prob.toFixed(2)], ['pocket size (SAS pts)', String(sc.sas)], ['Vina, CBT', `${sc.vina.toFixed(1)} kcal/mol`]] : [['true site', 'not detected'], ['', ''], ['', '']];
      rows.forEach(([a, b], i) => { if (!a) return; const y = ly + f.px(22) + i * f.px(19); text(f, a, lx, y, { size: 11, color: pal.mute }); text(f, b, W * 0.96, y, { size: 11, color: pal.ink, align: 'right', font: MONO }); });
        [['helix', SS_COL.H], ['strand', SS_COL.E], ['loop', SS_COL.C], ['ligand CBT', EL_COL.N]].forEach(([n, c], i) => {
          g.fillStyle = c; g.beginPath(); g.arc(lx + f.px(5), H * 0.58 + i * f.px(19), f.px(4.5), 0, 6.28); g.fill();
          text(f, n, lx + f.px(15), H * 0.58 + i * f.px(19), { size: 10.5, color: pal.ink, base: 'middle' });
        });
      }
      text(f, `r ${corr.before} → ${corr.after}`, W * 0.96, H * 0.905, { size: 18, color: pal.ink, align: 'right', font: MONO, weight: 500 });
      text(f, `score vs pocket volume · pose error ${pose.before} → ${pose.after} Å`, W * 0.96, H * 0.955, { size: 10.5, color: pal.mute, align: 'right' });
    },
  };
};
export default make;
