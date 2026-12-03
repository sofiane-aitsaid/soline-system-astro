// Scène 3D du hero : une sphère de nœuds reliés (le « système »), un noyau en fil de fer
// et un anneau avec satellites. Suit la souris, tourne au défilement, se met en pause hors écran.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Clock, Color, Float32BufferAttribute, Group, IcosahedronGeometry, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PerspectiveCamera, Points, PointsMaterial, Scene, SphereGeometry, TorusGeometry, Vector3, WebGLRenderer,
} from 'three';

export function mountHero3D(host: HTMLElement) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(document.body);
  const accent = new Color(css.getPropertyValue('--accent').trim() || '#00F7FF');
  const pop = new Color(css.getPropertyValue('--pop').trim() || '#7CF9FF');

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const root = new Group();
  root.position.set(0, -0.2, 0);
  scene.add(root);

  // Nœuds répartis sur une sphère (spirale de Fibonacci), légèrement irréguliers.
  const N = window.innerWidth < 700 ? 110 : 170;
  const R = 2.3;
  const pts: Vector3[] = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = Math.PI * (3 - Math.sqrt(5)) * i;
    const k = R * (0.92 + Math.random() * 0.16);
    pts.push(new Vector3(Math.cos(t) * r * k, y * k, Math.sin(t) * r * k));
  }

  // Points ronds dessinés sur un petit canvas.
  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  const g = dot.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const sprite = new CanvasTexture(dot);

  const colors = new Float32Array(N * 3);
  pts.forEach((_, i) => { const c = Math.random() < 0.25 ? pop : accent; c.toArray(colors, i * 3); });
  const pGeo = new BufferGeometry().setFromPoints(pts);
  pGeo.setAttribute('color', new BufferAttribute(colors, 3));
  const points = new Points(pGeo, new PointsMaterial({ size: 0.13, map: sprite, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  root.add(points);

  // Liens entre nœuds proches.
  const seg: number[] = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (pts[i].distanceTo(pts[j]) < 0.95) seg.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
  const lGeo = new BufferGeometry();
  lGeo.setAttribute('position', new Float32BufferAttribute(seg, 3));
  const lines = new LineSegments(lGeo, new LineBasicMaterial({ color: accent, transparent: true, opacity: 0.22, blending: AdditiveBlending }));
  root.add(lines);

  // Noyau : icosaèdre en fil de fer + sphère pleine sombre.
  const core = new Mesh(new IcosahedronGeometry(1.05, 1), new MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.75 }));
  const coreFill = new Mesh(new IcosahedronGeometry(1.0, 3), new MeshBasicMaterial({ color: pop, transparent: true, opacity: 0.08, depthWrite: false }));
  root.add(coreFill, core);

  // Anneau incliné avec satellites.
  const ringGroup = new Group();
  ringGroup.rotation.set(1.15, 0.25, 0.2);
  ringGroup.position.set(0, -0.2, 0);
  const ring = new Mesh(new TorusGeometry(3.05, 0.008, 8, 200), new MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45 }));
  ringGroup.add(ring);
  const sats: Mesh[] = [];
  [0, 2.1, 4.2].forEach((a, i) => {
    const s = new Mesh(new SphereGeometry(i === 0 ? 0.09 : 0.06, 16, 16), new MeshBasicMaterial({ color: i === 0 ? pop : accent }));
    s.userData.a = a;
    ringGroup.add(s);
    sats.push(s);
  });
  scene.add(ringGroup);

  // Taille et caméra
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = w / h < 0.9;
    camera.position.z = narrow ? 12 : 8.2;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(host);
  resize();

  // Souris et défilement
  const target = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    target.x = (e.clientX / window.innerWidth - 0.5) * 2;
    target.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);

  const clock = new Clock();
  let rx = 0, ry = 0;
  const frame = () => {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();
    const scroll = Math.min(window.scrollY / window.innerHeight, 1.5);
    rx += (target.y * 0.35 - rx) * 0.04;
    ry += (target.x * 0.5 - ry) * 0.04;
    root.rotation.y = t * 0.08 + ry + scroll * 0.8;
    root.rotation.x = rx + Math.sin(t * 0.3) * 0.05;
    core.rotation.y = -t * 0.25;
    core.rotation.x = t * 0.12;
    const s = 1 + Math.sin(t * 1.2) * 0.02;
    core.scale.setScalar(s);
    ringGroup.rotation.z = 0.2 + t * 0.05;
    sats.forEach((m, i) => { const a = m.userData.a + t * (0.35 + i * 0.12); m.position.set(Math.cos(a) * 3.05, Math.sin(a) * 3.05, 0); });
    (lines.material as LineBasicMaterial).opacity = 0.18 + Math.sin(t * 0.8) * 0.05;
    renderer.render(scene, camera);
  };
  if (reduce) { root.rotation.set(0.2, 0.6, 0); renderer.render(scene, camera); }
  else frame();
  host.classList.add('ready');
}
