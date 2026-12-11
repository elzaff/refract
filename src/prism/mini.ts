// One small falling crystal for the journey view: spins with its fall speed.
import * as THREE from 'three';
import { crystalGeometry, Sparkles, studioEnvironment } from './gem';

export interface MiniGem { setSpeed(v: number): void; setRunning(on: boolean): void }

export function createMiniGem(canvas: HTMLCanvasElement): MiniGem {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 6);
  // Reflective, not transmissive: there is no opaque backdrop behind it to refract.
  const mesh = new THREE.Mesh(
    crystalGeometry('journey', { sides: 6, length: 2, radius: 0.42, tip: 0.5, chunky: false }),
    new THREE.MeshPhysicalMaterial({ color: '#bfe6ff', emissive: '#7fb8ff', emissiveIntensity: 0.12, metalness: 0.25, roughness: 0.04, iridescence: 1, iridescenceIOR: 1.5, iridescenceThicknessRange: [200, 600], clearcoat: 1, flatShading: true, envMapIntensity: 1.8 }),
  );
  scene.add(mesh);
  const sparkles = new Sparkles(3, () => [mesh], 2);
  scene.add(sparkles.group);
  const size = () => { const s = canvas.clientWidth || 120; renderer.setSize(s, s, false); };
  size();
  window.addEventListener('resize', size);
  let speed = 0, spin = 0, running = false;
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!running) return;
    const t = clock.getElapsedTime();
    spin += 0.01 + Math.min(Math.abs(speed), 40) * 0.006;
    mesh.rotation.set(0.3 + Math.sin(t) * 0.1, spin, Math.max(-0.6, Math.min(0.6, speed * 0.02)));
    sparkles.update(t, Math.min(1, Math.abs(speed) / 30));
    renderer.render(scene, camera);
  });
  return { setSpeed(v) { speed = v; }, setRunning(on) { running = on; } };
}
