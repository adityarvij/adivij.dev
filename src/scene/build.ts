import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './textures';
import { playNote } from '../os/piano';
import { musicLevel, onNowPlaying } from '../os/nowPlaying';

/** Height of the desk's top surface, in metres. */
export const DESK_Y = 0.77;

export interface View {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

export interface Interactive {
  id: string;
  serial: string;
  label: string;
  action: string;
  root: THREE.Object3D;
  view: View;
  materials: THREE.MeshStandardMaterial[];
  /** If set, clicking runs this instead of moving the camera. */
  onClick?: () => void;
  /** Extra highlight for parts the emissive glow can't reach (e.g. the lamp's bulb). */
  onHover?: (on: boolean) => void;
}

const BEIGE = '#d8cfb6';

function std(color: THREE.ColorRepresentation, roughness = 0.7, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
}

function box(w: number, h: number, d: number, mat: THREE.Material | THREE.Material[]) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}

/** Material array for a box with a texture on one face (0:+x 1:-x 2:+y 3:-y 4:+z 5:-z). */
function faces(base: THREE.Material, face: number, mat: THREE.Material) {
  const arr = Array(6).fill(base);
  arr[face] = mat;
  return arr;
}

/** A cylinder spanning two points. */
function rod(a: THREE.Vector3, b: THREE.Vector3, radius: number, mat: THREE.Material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), 10), mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

export function buildScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#07080b');
  scene.fog = new THREE.Fog('#07080b', 2.5, 6);

  const interactives: Interactive[] = [];
  const animated: ((t: number) => void)[] = [];

  /* ---------- Room ---------- */
  const wallTex = T.wallTexture();
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(4, 2);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), std('#ffffff', 0.95, { map: wallTex }));
  wall.position.set(0, 2, -0.5);
  scene.add(wall);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), std('#0d0c0b', 0.9));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // Window with a night skyline
  const win = new THREE.Group();
  win.position.set(-0.85, 1.5, -0.49);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.62),
    new THREE.MeshBasicMaterial({ map: T.nightWindowTexture(), color: '#8a96b8' }),
  );
  win.add(glass);
  const frameMat = std('#2a2622', 0.8);
  for (const [w, h, x, y] of [
    [0.86, 0.04, 0, 0.33], [0.86, 0.05, 0, -0.335], [0.04, 0.7, -0.42, 0], [0.04, 0.7, 0.42, 0], [0.02, 0.62, 0, 0],
  ]) {
    const f = box(w, h, 0.03, frameMat);
    f.position.set(x, y, 0.01);
    win.add(f);
  }
  scene.add(win);

  /* ---------- Desk ---------- */
  const woodTex = T.woodTexture();
  const woodMat = std('#ffffff', 0.55, { map: woodTex });
  const top = box(1.8, 0.04, 0.9, woodMat);
  top.position.set(0, DESK_Y - 0.02, -0.03);
  scene.add(top);
  const legMat = std('#2a1b11', 0.7);
  for (const x of [-0.85, 0.85]) for (const z of [-0.43, 0.37]) {
    const leg = box(0.05, DESK_Y - 0.04, 0.05, legMat);
    leg.position.set(x, (DESK_Y - 0.04) / 2, z);
    scene.add(leg);
  }

  /* ---------- Computer: a big beige all-in-one (LC 575-style, 14" CRT) ---------- */
  const beige = std(BEIGE, 0.6);
  const screenTex = T.desktopTexture();
  const saver = new T.Screensaver();
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, color: new THREE.Color(1.15, 1.15, 1.15) });
  let saverOn = false;

  const MAC = { w: 0.33, h: 0.41, d: 0.42, lift: 0.01 };
  const SCREEN_Y = MAC.lift + 0.235; // centre of the CRT above the desk
  const SCREEN_W = 0.27, SCREEN_H = 0.2025; // 4:3, matches the 640×480 desktop
  const FRONT = MAC.d / 2; // local z of the front face
  const monitor = new THREE.Group();
  monitor.position.set(0, DESK_Y, -0.15);
  {
    // recessed foot so the body seems to float a hair above the desk
    const foot = box(MAC.w - 0.05, MAC.lift, MAC.d - 0.08, std('#b9b199', 0.7));
    foot.position.y = MAC.lift / 2;
    monitor.add(foot);

    // body: chunky rounded box; the front stays square, the CRT housing behind it tapers and slopes
    const bodyGeo = new RoundedBoxGeometry(MAC.w, MAC.h, MAC.d, 4, 0.03);
    const bp = bodyGeo.attributes.position;
    const taperFrom = FRONT - 0.13;
    for (let i = 0; i < bp.count; i++) {
      const z = bp.getZ(i);
      if (z >= taperFrom) continue;
      const k = (taperFrom - z) / (taperFrom + FRONT);
      bp.setX(i, bp.getX(i) * (1 - 0.28 * k));
      if (bp.getY(i) > 0) bp.setY(i, bp.getY(i) - 0.09 * k);
    }
    bodyGeo.computeVertexNormals();
    const body = new THREE.Mesh(bodyGeo, beige);
    body.position.y = MAC.lift + MAC.h / 2;
    monitor.add(body);

    // screen surround, dark recess, then slightly bulged glass
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W + 0.04, SCREEN_H + 0.035), std('#cbc3a9', 0.65));
    frame.position.set(0, SCREEN_Y, FRONT + 0.0005);
    monitor.add(frame);
    const recess = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W + 0.018, SCREEN_H + 0.016), std('#1c1c1a', 0.9));
    recess.position.set(0, SCREEN_Y, FRONT + 0.001);
    monitor.add(recess);

    const sw = SCREEN_W, sh = SCREEN_H;
    const screenGeo = new THREE.PlaneGeometry(sw, sh, 16, 12);
    const sp = screenGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const nx = sp.getX(i) / (sw / 2), ny = sp.getY(i) / (sh / 2);
      sp.setZ(i, 0.007 * (1 - nx * nx * 0.6) * (1 - ny * ny * 0.6));
    }
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, SCREEN_Y, FRONT + 0.0012);
    screen.name = 'screen';
    monitor.add(screen);

    // chin: a groove, speaker grilles either side, floppy slot in the middle
    const CHIN_Y = MAC.lift + 0.06;
    const groove = box(MAC.w - 0.05, 0.002, 0.002, std('#a59d86', 0.8));
    groove.position.set(0, MAC.lift + 0.105, FRONT + 0.001);
    monitor.add(groove);

    const holeGeo = new THREE.BoxGeometry(0.004, 0.004, 0.002);
    const holes = new THREE.InstancedMesh(holeGeo, std('#2a2824', 0.9), 2 * 6 * 4);
    const hm = new THREE.Matrix4();
    let h = 0;
    for (const side of [-1, 1]) for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      hm.makeTranslation(side * 0.115 + (c - 2.5) * 0.009, CHIN_Y + (r - 1.5) * 0.009, FRONT + 0.001);
      holes.setMatrixAt(h++, hm);
    }
    monitor.add(holes);

    const slotSurround = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.02), std('#c4bca2', 0.7));
    slotSurround.position.set(0, CHIN_Y, FRONT + 0.0005);
    monitor.add(slotSurround);
    const slot = box(0.09, 0.005, 0.003, std('#1a1a18', 0.9));
    slot.position.set(0, CHIN_Y, FRONT + 0.001);
    monitor.add(slot);

  }
  scene.add(monitor);

  // Keyboard (decor)
  const kb = new THREE.Group();
  kb.position.set(-0.03, DESK_Y, 0.2);
  kb.rotation.x = 0.04;
  {
    const cols = 12;
    const base = box(0.34, 0.022, 0.15, beige);
    base.position.y = 0.011;
    kb.add(base);
    const keyGeo = new THREE.BoxGeometry(0.021, 0.012, 0.021);
    const keys = new THREE.InstancedMesh(keyGeo, std('#e6dfcb', 0.6), cols * 4);
    const m = new THREE.Matrix4();
    const x0 = -((cols - 1) * 0.026) / 2 - 0.003;
    let n = 0;
    for (let r = 0; r < 4; r++) for (let c = 0; c < cols; c++) {
      m.makeTranslation(x0 + c * 0.026 + (r % 2) * 0.006, 0.027, -0.05 + r * 0.026);
      keys.setMatrixAt(n++, m);
    }
    kb.add(keys);
    const space = box(0.13, 0.012, 0.021, std('#e6dfcb', 0.6));
    space.position.set(0, 0.027, 0.054);
    kb.add(space);
  }
  scene.add(kb);

  // One-button mouse with its cord running back to the Mac (decor)
  {
    const mouse = new THREE.Group();
    mouse.position.set(0.225, DESK_Y, 0.22);
    mouse.rotation.y = -0.08;
    const mBody = new THREE.Mesh(new RoundedBoxGeometry(0.058, 0.03, 0.098, 2, 0.008), beige);
    mBody.position.y = 0.015;
    mouse.add(mBody);
    const button = box(0.048, 0.003, 0.03, std('#cdc5ab', 0.6));
    button.position.set(0, 0.0305, -0.028);
    mouse.add(button);
    scene.add(mouse);

    const cord = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.222, DESK_Y + 0.006, 0.17),
      new THREE.Vector3(0.21, DESK_Y + 0.004, 0.11),
      new THREE.Vector3(0.185, DESK_Y + 0.004, 0.03),
      new THREE.Vector3(0.19, DESK_Y + 0.004, -0.06),
      new THREE.Vector3(0.15, DESK_Y + 0.02, -0.22),
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(cord, 40, 0.0025, 6), std('#bfb7a0', 0.7)));
  }

  /* ---------- Lamp (decor + main light) ---------- */
  const lamp = new THREE.Group();
  lamp.position.set(-0.68, DESK_Y, -0.26);
  const bulbWorld = new THREE.Vector3();
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 1.1) });
  const shadeInnerMat = std('#fff2dc', 0.6, { side: THREE.BackSide, emissive: '#ffb86b', emissiveIntensity: 0.35 });
  shadeInnerMat.userData.noHighlight = true;
  {
    const metal = std('#2f3b33', 0.45, { metalness: 0.4 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.02, 24), metal);
    base.position.y = 0.01;
    lamp.add(base);
    const j1 = new THREE.Vector3(0, 0.02, 0);
    const j2 = new THREE.Vector3(0.04, 0.38, 0.04);
    const j3 = new THREE.Vector3(0.2, 0.44, 0.16);
    lamp.add(rod(j1, j2, 0.007, metal));
    lamp.add(rod(j2, j3, 0.007, metal));

    const shade = new THREE.Group();
    shade.position.copy(j3);
    shade.rotation.set(-0.35, 0, 0.55);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.1, 24, 1, true), metal);
    const inner = new THREE.Mesh(
      new THREE.ConeGeometry(0.074, 0.1, 24, 1, true),
      shadeInnerMat,
    );
    outer.position.y = inner.position.y = -0.04;
    shade.add(outer, inner);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), bulbMat);
    bulb.position.y = -0.07;
    shade.add(bulb);
    lamp.add(shade);
    scene.add(lamp);
    lamp.updateMatrixWorld(true);
    bulb.getWorldPosition(bulbWorld);
  }

  /* ---------- Interactive props ---------- */

  // Resume: a small stack of US-letter sheets; the top one shows the real resume (public/resume.jpg)
  const resumeTex = new THREE.TextureLoader().load('/resume.jpg');
  resumeTex.colorSpace = THREE.SRGBColorSpace;
  resumeTex.anisotropy = 16;
  const resume = new THREE.Group();
  resume.position.set(0.4, DESK_Y, 0.13);
  resume.rotation.y = -0.18;
  {
    const paper = std('#e7e1d1', 0.95);
    for (let i = 0; i < 3; i++) {
      const isTop = i === 2;
      const sheet = box(0.216, 0.0015, 0.279, isTop ? faces(paper, 2, std('#ffffff', 0.95, { map: resumeTex })) : paper);
      sheet.position.set((i - 1) * 0.004, 0.001 + i * 0.0016, (1 - i) * 0.003);
      sheet.rotation.y = (i - 1) * 0.03;
      if (isTop) sheet.name = 'resume-top';
      resume.add(sheet);
    }
  }
  scene.add(resume);

  // CD cases wearing real album covers from public/music. Clicking a stack opens the music app.
  const coverLoader = new THREE.TextureLoader();
  const coverCache = new Map<string, THREE.Texture>();
  const coverTex = (url: string) => {
    let tex = coverCache.get(url);
    if (!tex) {
      tex = coverLoader.load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      coverCache.set(url, tex);
    }
    return tex;
  };
  const coverUrl = (name: string) => `/music/${name}.jpg`;
  const cdStack = (covers: string[], x: number, z: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, DESK_Y, z);
    g.rotation.y = rotY;
    const plastic = std('#1a1a1c', 0.3);
    const jitter = [[0, 0, 0], [0.006, -0.004, -0.12], [-0.004, 0.005, 0.09], [0.005, 0.002, -0.06]];
    let topMat!: THREE.MeshStandardMaterial;
    covers.forEach((name, i) => {
      const cd = new THREE.Group();
      cd.add(box(0.142, 0.01, 0.125, plastic));
      const mat = std('#ffffff', 0.35, { map: coverTex(coverUrl(name)) });
      const cover = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), mat);
      cover.rotation.x = -Math.PI / 2;
      cover.position.set(0.008, 0.0052, 0); // the spine sits on the left
      cd.add(cover);
      const [jx, jz, jr] = jitter[i % jitter.length];
      cd.position.set(jx, 0.005 + i * 0.0102, jz);
      cd.rotation.y = jr;
      g.add(cd);
      topMat = mat;
    });
    scene.add(g);
    const defaultTop = coverUrl(covers[covers.length - 1]);
    const stack = {
      group: g,
      top: defaultTop,
      /** Swap the top cover (null puts the original back). */
      setTop(url: string | null) {
        stack.top = url ?? defaultTop;
        topMat.map = coverTex(stack.top);
        topMat.needsUpdate = true;
      },
    };
    return stack;
  };
  // left of the Mac, where the notebook used to be; its top CD follows what's playing
  const leftStack = cdStack(['gourmet', 'the-cure', 'sedition', 'slime-season'], -0.4, -0.15, 0.25);
  const rightStack = cdStack(['pain', 'electric-feel'], 0.63, -0.17, 0.3);
  onNowPlaying((np) => leftStack.setTop(np.cover));

  // glow-in-the-dark stars on the wall, only visible with the lamp off
  const starPositions: number[] = [];
  {
    let seed = 9;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 26; i++) starPositions.push(-0.35 + r() * 1.5, 1.25 + r() * 0.75, -0.495);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    map: T.starSprite(),
    color: new THREE.Color(0.75, 1.3, 0.95),
    size: 0.018,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.raycast = () => {}; // never block clicks
  scene.add(stars);

  // Playable two-octave MIDI keyboard
  const midi = new THREE.Group();
  midi.position.set(-0.47, DESK_Y, 0.18);
  midi.rotation.y = 0.12;
  {
    const body = box(0.32, 0.03, 0.12, std('#26282d', 0.5));
    body.position.y = 0.015;
    midi.add(body);
    const white = std('#efece4', 0.4);
    const black = std('#111', 0.4);
    const wCount = 14, wW = 0.0195, x0 = -((wCount - 1) * wW) / 2;
    const semitones = [0, 2, 4, 5, 7, 9, 11];
    const makePlayable = (key: THREE.Mesh, note: number) => {
      const restY = key.position.y;
      let pressedUntil = 0;
      key.userData.playNote = () => {
        playNote(note);
        pressedUntil = performance.now() + 180;
      };
      animated.push(() => {
        key.position.y = restY - (performance.now() < pressedUntil ? 0.004 : 0);
      });
    };
    for (let i = 0; i < wCount; i++) {
      const k = box(0.018, 0.008, 0.066, white);
      k.position.set(x0 + i * wW, 0.033, 0.022);
      makePlayable(k, 60 + Math.floor(i / 7) * 12 + semitones[i % 7]);
      midi.add(k);
      if ([0, 1, 3, 4, 5].includes(i % 7) && i < wCount - 1) {
        const bk = box(0.011, 0.01, 0.04, black);
        bk.position.set(x0 + (i + 0.5) * wW, 0.037, 0.008);
        makePlayable(bk, 61 + Math.floor(i / 7) * 12 + semitones[i % 7]);
        midi.add(bk);
      }
    }
    const knob = std('#c9c2ad', 0.5);
    for (let i = 0; i < 4; i++) {
      const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 12), knob);
      kn.position.set(0.05 + i * 0.026, 0.035, -0.035);
      midi.add(kn);
    }
    const lcd = box(0.07, 0.002, 0.022, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 2.2, 1.4) }));
    lcd.position.set(-0.08, 0.031, -0.035);
    midi.add(lcd);
  }
  scene.add(midi);

  // Contact: business cards + a little phone
  const contact = new THREE.Group();
  contact.position.set(0.66, DESK_Y, 0.22);
  contact.rotation.y = -0.35;
  {
    const cardEdge = std('#e6dfcb', 0.9);
    for (let i = 0; i < 3; i++) {
      const c = box(0.089, 0.0012, 0.051, i === 2 ? faces(cardEdge, 2, std('#ffffff', 0.9, { map: T.cardTexture() })) : cardEdge);
      c.position.set(0.04, 0.0006 + i * 0.0013, 0);
      c.rotation.y = (i - 1) * 0.05;
      contact.add(c);
    }
    const phone = box(0.05, 0.016, 0.11, std('#3a3c40', 0.4));
    phone.position.set(-0.05, 0.008, -0.01);
    phone.rotation.y = 0.2;
    contact.add(phone);
    const pScreen = box(0.034, 0.001, 0.038, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.9, 1.1) }));
    pScreen.position.set(0, 0.0085, -0.025);
    phone.add(pScreen);
  }
  scene.add(contact);

  // Mug (decor)
  {
    const mugMat = std('#f8f8f5', 0.22);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.095, 64, 1, true), mugMat);
    mugMat.side = THREE.DoubleSide;
    mug.position.set(0.33, DESK_Y + 0.0475, -0.27);
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0394, 0.0369, 0.06, 32, 1, true, -0.95, 1.9),
      std('#ffffff', 0.3, { map: T.mugLabelTexture() }),
    );
    mug.add(label);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0388, 0.0018, 12, 64), mugMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.047;
    mug.add(rim);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.038, 24), std('#1d0f07', 0.2));
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.035;
    mug.add(coffee);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.036, 24), mugMat);
    bottom.rotation.x = Math.PI / 2;
    bottom.position.y = -0.047;
    mug.add(bottom);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 16, 40, Math.PI), mugMat);
    handle.rotation.z = Math.PI / 2;
    handle.scale.x = 1.35;
    handle.position.x = -0.037;
    mug.add(handle);
    scene.add(mug);
  }

  // A pair of vintage bookshelf speakers at the back: walnut cabinets, cloth grilles, toed in
  {
    const SPK = { w: 0.16, h: 0.25, d: 0.15, lift: 0.008 };
    const walnut = std('#ffffff', 0.5, { map: T.walnutTexture() });
    const grille = std('#ffffff', 1, { map: T.grilleTexture() });
    const plinth = std('#1c130c', 0.8);
    const brass = std('#c9a45c', 0.35, { metalness: 0.8 });
    for (const [x, rotY] of [[-0.42, 0.18], [0.58, -0.18]] as const) {
      const spk = new THREE.Group();
      spk.position.set(x, DESK_Y, -0.38);
      spk.rotation.y = rotY;
      const base = box(SPK.w - 0.02, SPK.lift, SPK.d - 0.02, plinth);
      base.position.y = SPK.lift / 2;
      const cab = new THREE.Mesh(new RoundedBoxGeometry(SPK.w, SPK.h, SPK.d, 2, 0.006), walnut);
      cab.position.y = SPK.lift + SPK.h / 2;
      // cloth panel inside a thin wood frame
      const cloth = box(SPK.w - 0.022, SPK.h - 0.022, 0.002, grille);
      cloth.position.set(0, cab.position.y, SPK.d / 2 + 0.0005);
      const badge = box(0.022, 0.006, 0.001, brass);
      badge.position.set(0, SPK.lift + 0.024, SPK.d / 2 + 0.002);
      spk.add(base, cab, cloth, badge);
      scene.add(spk);
    }
  }

  /* ---------- Lights ---------- */
  scene.add(new THREE.HemisphereLight('#3a4566', '#1a120c', 1.0));

  const moon = new THREE.DirectionalLight('#7f95d6', 0.5);
  moon.position.set(-1.2, 2.2, -1.5);
  scene.add(moon);

  const lampLight = new THREE.SpotLight('#ffb46b', 0.9, 3, 1.0, 0.8, 2);
  lampLight.position.copy(bulbWorld);
  lampLight.target.position.set(-0.2, DESK_Y, 0.1);
  scene.add(lampLight, lampLight.target);

  const lampFill = new THREE.PointLight('#ffa860', 0.08, 1.5, 2);
  lampFill.position.copy(bulbWorld).add(new THREE.Vector3(0, 0.05, 0));
  scene.add(lampFill);

  const rightFill = new THREE.PointLight('#ffcf9a', 0.18, 2.2, 2);
  rightFill.position.set(0.9, 1.5, 0.6);
  scene.add(rightFill);

  const screenGlow = new THREE.PointLight('#e6eeff', 0.05, 1.2, 2);
  screenGlow.position.set(0, DESK_Y + 0.3, 0.25);
  scene.add(screenGlow);
  animated.push((t) => { screenGlow.intensity = 0.05 + Math.sin(t * 60) * 0.002 + Math.sin(t * 1.3) * 0.004; });

  /* ---------- Register interactives ---------- */
  const register = (
    id: string, serial: string, label: string, action: string, root: THREE.Object3D,
    view?: View, onClick?: () => void, onHover?: (on: boolean) => void,
  ) => {
    root.userData.interactiveId = id;
    const materials = new Set<THREE.MeshStandardMaterial>();
    root.traverse((o) => {
      const mats = (o as THREE.Mesh).material;
      if (!mats) return;
      (Array.isArray(mats) ? mats : [mats]).forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial && !m.userData.noHighlight) materials.add(m);
      });
    });
    root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(root);
    const center = bb.getCenter(new THREE.Vector3());
    const size = bb.getSize(new THREE.Vector3()).length();
    const d = Math.max(0.32, size * 1.25);
    interactives.push({
      id, serial, label, action, root, onClick, onHover,
      materials: [...materials],
      view: view ?? { position: center.clone().add(new THREE.Vector3(0, d * 0.8, d * 0.6)), target: center },
    });
  };

  // monitor view: face-on, screen fills the frame
  const screenCenter = new THREE.Vector3(0, DESK_Y + SCREEN_Y, monitor.position.z + FRONT);
  register('monitor', 'MAC', 'Computer', 'Boots the desktop (Phase 1, not built yet)', monitor, {
    position: screenCenter.clone().add(new THREE.Vector3(0, 0, 0.35)),
    target: screenCenter.clone(),
  });
  // resume view: nearly top-down so the page is readable
  const paperCenter = new THREE.Vector3(0.4, DESK_Y, 0.13);
  register('resume', 'DOC-01', 'Resume', 'Opens resume.pdf', resume, {
    position: paperCenter.clone().add(new THREE.Vector3(0, 0.4, 0.07)),
    target: paperCenter.clone(),
  });

  register('midi', '', 'Keyboard', 'Click the keys to play notes', midi);

  // Lamp: click toggles the light, no camera move
  let lampOn = true;
  const lampOnColor = bulbMat.color.clone();
  const lampOffColor = new THREE.Color('#2a2622');
  // hovering brightens the bulb (or gives an unlit bulb a warm tint)
  const lampOnHover = lampOnColor.clone().multiplyScalar(1.35);
  const lampOffHover = new THREE.Color('#8a6a48');
  const lampLevels = { spot: lampLight.intensity, fill: lampFill.intensity };
  let lampHovered = false;
  const paintBulb = () =>
    bulbMat.color.copy(lampOn ? (lampHovered ? lampOnHover : lampOnColor) : lampHovered ? lampOffHover : lampOffColor);
  register('lamp', '', 'Lamp', 'Turn the light on or off', lamp, undefined, () => {
    lampOn = !lampOn;
    lampLight.intensity = lampOn ? lampLevels.spot : 0;
    lampFill.intensity = lampOn ? lampLevels.fill : 0;
    shadeInnerMat.emissiveIntensity = lampOn ? 0.35 : 0;
    paintBulb();
  }, (on) => { lampHovered = on; paintBulb(); });

  // lamp pulses gently to the bass of whatever's playing; stars fade in when it's off
  let level = 0;
  animated.push(() => {
    level += (musicLevel() - level) * 0.35;
    const k = lampOn ? 1 + level * 0.7 : 0;
    lampLight.intensity = lampLevels.spot * k;
    lampFill.intensity = lampLevels.fill * k;
    shadeInnerMat.emissiveIntensity = lampOn ? 0.35 * (1 + level) : 0;
    starMat.opacity += ((lampOn ? 0 : 0.9) - starMat.opacity) * 0.04;
    stars.visible = starMat.opacity > 0.01;
  });

  // CD stacks: open the music app on the album on top
  for (const [id, stack] of [['cds-left', leftStack], ['cds-right', rightStack]] as const) {
    register(id, '', 'CDs', 'Opens the music app', stack.group, undefined, () =>
      dispatchEvent(new CustomEvent('desk:music', { detail: { cover: stack.top } })),
    );
  }

  // screensaver: swaps the Mac's still desktop picture for an animation
  let lastT = 0;
  animated.push((t) => {
    const dt = Math.min(0.1, t - lastT);
    lastT = t;
    if (saverOn) saver.update(dt);
  });
  const setScreensaver = (on: boolean) => {
    if (on === saverOn) return;
    saverOn = on;
    screenMat.map = on ? saver.texture : screenTex;
    screenMat.needsUpdate = true;
  };

  const tick = (t: number) => animated.forEach((fn) => fn(t));

  // the live HTML desktop sits just in front of the bulged glass
  const screen = { center: screenCenter.clone().add(new THREE.Vector3(0, 0, 0.009)), width: SCREEN_W, height: SCREEN_H };

  return { scene, interactives, tick, screen, setScreensaver };
}
