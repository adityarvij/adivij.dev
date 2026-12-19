/** The 3D desk. Loaded only on desktop-class devices (see main.ts). */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { createDesktop, SCREEN_PX } from './os/desktop';
import { buildScene, type Interactive } from './scene/build';
import { CameraRig, WIDE_VIEW } from './scene/rig';
import { openLink, resumeLinkAt } from './resumeLinks';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Renderer ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.getElementById('app')!.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.01, 30);
const rig = new CameraRig(camera, reduceMotion);

// Wait for the pixel font so canvas textures use it, but never longer than ~800ms.
await Promise.race([document.fonts.load('20px "DotGothic16"'), new Promise((r) => setTimeout(r, 800))]);

const { scene, interactives, tick, screen, setScreensaver } = buildScene();

/* ---------- Live desktop on the Mac's screen (HTML via CSS3D) ---------- */
const cssRenderer = new CSS3DRenderer();
cssRenderer.domElement.id = 'css-layer';
document.getElementById('app')!.appendChild(cssRenderer.domElement);
const cssScene = new THREE.Scene();
// "Shut Down" in the Special menu takes you back to the desk
const desktop = createDesktop({ onShutDown: () => back() });
const screenObj = new CSS3DObject(desktop.element);
screenObj.position.copy(screen.center);
screenObj.scale.setScalar(screen.width / SCREEN_PX.w);
cssScene.add(screenObj);
let desktopOn = false;
function setDesktop(on: boolean) {
  if (on === desktopOn) return;
  desktopOn = on;
  if (!on) desktop.closeMenu();
  else desktop.boot(); // startup screen the first time only
  desktop.element.classList.toggle('on', on);
  desktop.element.style.pointerEvents = on ? 'auto' : 'none';
  desktop.element.inert = !on;
}
desktop.element.style.pointerEvents = 'none';
desktop.element.inert = true;

/* ---------- Post-processing (bloom on the CRT, LEDs and bulb) ---------- */
const composer = new EffectComposer(renderer);
composer.renderTarget1.samples = 4;
composer.renderTarget2.samples = 4;
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.5, 0.88);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------- Sizing ---------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h;
  // keep at least ~62° horizontal field of view so the desk fits on narrow windows
  const minHFov = THREE.MathUtils.degToRad(62);
  const vFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(minHFov / 2) / camera.aspect));
  camera.fov = Math.max(40, Math.min(vFov, 75));
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  cssRenderer.setSize(w, h);
}
addEventListener('resize', resize);
resize();

/* ---------- Interaction ---------- */
const nav = document.getElementById('nav')!;
const backBtn = document.getElementById('back') as HTMLButtonElement;

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2(-10, -10);
const pointer = new THREE.Vector2();
let hovered: Interactive | null = null;
let focused: Interactive | null = null;
const HOVER = new THREE.Color('#ffb86b');

const byId = new Map(interactives.map((i) => [i.id, i]));
const baseEmissive = new Map<THREE.MeshStandardMaterial, { color: THREE.Color; intensity: number }>();
interactives.forEach((i) =>
  i.materials.forEach((m) => baseEmissive.set(m, { color: m.emissive.clone(), intensity: m.emissiveIntensity })),
);

function setHighlight(item: Interactive | null, on: boolean) {
  if (!item) return;
  item.onHover?.(on);
  item.materials.forEach((m) => {
    const base = baseEmissive.get(m)!;
    if (on) {
      m.emissive.copy(HOVER);
      m.emissiveIntensity = 0.16;
    } else {
      m.emissive.copy(base.color);
      m.emissiveIntensity = base.intensity;
    }
  });
}

function pick(): { item: Interactive | null; link: string | null; playNote?: () => void } {
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(scene.children, true)[0];
  let item: Interactive | null = null;
  for (let o: THREE.Object3D | null = hit?.object ?? null; o; o = o.parent) {
    if (o.userData.interactiveId) { item = byId.get(o.userData.interactiveId) ?? null; break; }
  }
  // links on the resume page only work once you've zoomed in on it
  let link: string | null = null;
  if (hit?.uv && focused?.id === 'resume' && hit.object.name === 'resume-top' && hit.face?.materialIndex === 2) {
    link = resumeLinkAt(hit.uv.x, hit.uv.y);
  }
  return { item, link, playNote: hit?.object.userData.playNote };
}

function focus(item: Interactive) {
  focused = item;
  rig.goTo(item.view);
  nav.hidden = false;
  backBtn.focus({ preventScroll: true });
}

function back() {
  if (!focused) return;
  focused = null;
  rig.goTo(WIDE_VIEW, true);
  nav.hidden = true;
}

renderer.domElement.addEventListener('pointermove', (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  pointer.copy(ndc);
});
renderer.domElement.addEventListener('pointerleave', () => ndc.set(-10, -10));
renderer.domElement.addEventListener('click', (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  const { item, link, playNote } = pick();
  if (playNote) {
    playNote();
    if (item && item !== focused) focus(item);
  }
  else if (link) openLink(link);
  else if (item?.onClick) item.onClick();
  else if (item && item !== focused) focus(item);
  else if (!item) back();
});
backBtn.addEventListener('click', back);

// clicking a CD stack zooms to the Mac and opens the music app on that album
addEventListener('desk:music', (e) => {
  const monitor = byId.get('monitor');
  if (monitor && focused !== monitor) focus(monitor);
  desktop.open('music', (e as CustomEvent<{ cover: string }>).detail);
});

// screensaver after a while with no input, while looking at the whole desk
const IDLE_MS = 25_000;
let lastActivity = performance.now();
for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel']) {
  addEventListener(type, () => { lastActivity = performance.now(); }, { passive: true });
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') back(); });

function updateHover() {
  const { item, link } = rig.moving ? { item: null, link: null } : pick();
  // don't glow the thing you're already looking at
  const glow = item && item !== focused ? item : null;
  if (glow !== hovered) {
    setHighlight(hovered, false);
    setHighlight(glow, true);
    hovered = glow;
  }
  renderer.domElement.style.cursor = glow || link || item?.id === 'midi' ? 'pointer' : '';
}

/* ---------- Loop (paused while the tab is hidden) ---------- */
const timer = new THREE.Timer();
function frame(time: number) {
  timer.update(time);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();
  rig.update(dt, pointer);
  tick(t);
  updateHover();
  composer.render(dt);
  // show the live desktop only once the camera has settled on the screen
  setDesktop(focused?.id === 'monitor' && !rig.moving);
  setScreensaver(!focused && performance.now() - lastActivity > IDLE_MS);
  cssRenderer.render(cssScene, camera);
}
function setRunning(run: boolean) {
  renderer.setAnimationLoop(run ? frame : null);
  if (run) timer.reset();
}
document.addEventListener('visibilitychange', () => setRunning(!document.hidden));

setRunning(true);
requestAnimationFrame(() => document.getElementById('loading')!.classList.add('done'));
