import * as THREE from 'three';

const FONT = `'DotGothic16', ui-monospace, Menlo, monospace`;

function canvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Seeded RNG so textures look the same on every load. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export function woodTexture() {
  return canvasTexture(1024, 512, (c, w, h) => {
    const r = rng(7);
    c.fillStyle = '#4a2e1c';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = r() * h;
      c.strokeStyle = r() > 0.5 ? `rgba(20,10,4,${r() * 0.35})` : `rgba(120,80,50,${r() * 0.18})`;
      c.lineWidth = 0.5 + r() * 2.5;
      c.beginPath();
      c.moveTo(0, y);
      for (let x = 0; x <= w; x += 64) c.lineTo(x, y + Math.sin(x * 0.004 + i) * 4 + (r() - 0.5) * 2);
      c.stroke();
    }
  });
}

/** Warm walnut veneer for the speaker cabinets: lighter than the desk, with fine grain. */
export function walnutTexture() {
  return canvasTexture(512, 256, (c, w, h) => {
    const r = rng(11);
    c.fillStyle = '#6a4127';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const y = r() * h;
      c.strokeStyle = r() > 0.45 ? `rgba(30,14,6,${r() * 0.4})` : `rgba(170,110,65,${r() * 0.2})`;
      c.lineWidth = 0.4 + r() * 1.6;
      c.beginPath();
      c.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.01 + i * 0.7) * 3 + (r() - 0.5));
      c.stroke();
    }
  });
}

/** Woven grille cloth: a tight tan-brown weave with faint vertical ribs. */
export function grilleTexture() {
  return canvasTexture(256, 384, (c, w, h) => {
    const r = rng(5);
    c.fillStyle = '#4a3a2b';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      c.fillStyle = `rgba(150,120,85,${0.18 + r() * 0.08})`;
      c.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 2) {
      c.fillStyle = `rgba(20,14,8,${0.15 + r() * 0.08})`;
      c.fillRect(x, 0, 1, h);
    }
    for (let x = 6; x < w; x += 14) {
      c.fillStyle = 'rgba(10,6,3,0.22)';
      c.fillRect(x, 0, 3, h);
    }
  });
}

export function wallTexture() {
  return canvasTexture(512, 512, (c, w, h) => {
    const r = rng(3);
    c.fillStyle = '#1a1c22';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = `rgba(255,255,255,${r() * 0.025})`;
      c.fillRect(r() * w, r() * h, 2, 2);
    }
  });
}

export function nightWindowTexture() {
  return canvasTexture(512, 512, (c, w, h) => {
    const r = rng(11);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#05070f');
    g.addColorStop(0.6, '#101a33');
    g.addColorStop(1, '#1f2140');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // stars
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(220,230,255,${0.2 + r() * 0.5})`;
      c.fillRect(r() * w, r() * h * 0.5, 1.5, 1.5);
    }
    // moon
    c.fillStyle = 'rgba(230,235,255,0.9)';
    c.beginPath();
    c.arc(w * 0.72, h * 0.2, 22, 0, Math.PI * 2);
    c.fill();
    // skyline
    let x = 0;
    while (x < w) {
      const bw = 30 + r() * 60;
      const bh = 80 + r() * 220;
      c.fillStyle = '#06070c';
      c.fillRect(x, h - bh, bw, bh);
      for (let wy = h - bh + 8; wy < h - 6; wy += 12) {
        for (let wx = x + 5; wx < x + bw - 5; wx += 9) {
          if (r() > 0.82) {
            c.fillStyle = r() > 0.3 ? 'rgba(255,200,120,0.8)' : 'rgba(160,200,255,0.7)';
            c.fillRect(wx, wy, 4, 5);
          }
        }
      }
      x += bw + 2;
    }
  });
}

export function cardTexture() {
  return canvasTexture(356, 204, (c, w, h) => {
    c.fillStyle = '#f2ecdc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1b1b1b';
    c.font = `28px ${FONT}`;
    c.fillText('ADITYA VIJ', 24, 70);
    c.font = `14px ${FONT}`;
    c.fillStyle = '#555';
    c.fillText('software engineer', 24, 96);
    c.fillText('github.com/adityarvij', 24, 170);
    c.fillStyle = '#b8402e';
    c.fillRect(w - 50, 24, 26, 26);
  });
}

/**
 * Still picture of the desktop for when the camera is far away.
 * Mirrors src/os (menu bar, patterned background, icon column); the live HTML takes over on zoom.
 */
export function desktopTexture() {
  const SYS = 'Geneva, Verdana, Tahoma, sans-serif';
  return canvasTexture(640, 480, (c, w, h) => {
    // gray dithered desktop
    c.fillStyle = '#b9b9b9';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#9c9c9c';
    for (let y = 0; y < h; y += 2) for (let x = (y / 2) % 2 ? 1 : 0; x < w; x += 2) c.fillRect(x, y, 1, 1);

    // menu bar
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, 20);
    c.fillStyle = '#111';
    c.fillRect(0, 20, w, 1);
    c.font = `bold 12px ${SYS}`;
    c.textBaseline = 'middle';
    let x = 17;
    for (const t of ['adi', 'File', 'Edit', 'View', 'Label', 'Special']) {
      c.fillText(t, x, 11);
      x += c.measureText(t).width + 18;
    }

    // desktop icons down the right edge, trash at the bottom
    const cx = w - 6 - 37;
    const drawIcon = (label: string, top: number) => {
      const y = 21 + top;
      c.fillStyle = '#fff';
      c.fillRect(cx - 13, y + 5, 26, 22);
      c.strokeStyle = '#111';
      c.lineWidth = 1.5;
      c.strokeRect(cx - 13, y + 5, 26, 22);
      c.font = `10px ${SYS}`;
      const tw = c.measureText(label).width;
      c.fillStyle = '#fff';
      c.fillRect(cx - tw / 2 - 3, y + 34, tw + 6, 13);
      c.fillStyle = '#111';
      c.textAlign = 'center';
      c.fillText(label, cx, y + 41);
      c.textAlign = 'left';
    };
    drawIcon('Macintosh HD', 6);
    ['resume', 'projects', 'music', 'contact'].forEach((l, i) => drawIcon(l, 62 + i * 56));
    drawIcon('Trash', h - 21 - 56);

    // faint scanlines + vignette
    c.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
    const v = c.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.85);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.35)');
    c.fillStyle = v;
    c.fillRect(0, 0, w, h);
  });
}

/** Soft round dot for the glow-in-the-dark stars. */
export function starSprite() {
  return canvasTexture(64, 64, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
}

/** Idle screensaver for the Mac: winged floppy disks drifting across a starry black screen. */
export class Screensaver {
  readonly texture: THREE.CanvasTexture;
  private c: CanvasRenderingContext2D;
  private w = 320;
  private h = 240;
  private t = 0;
  private flyers: { x: number; y: number; v: number; phase: number; hue: string }[] = [];
  private stars: { x: number; y: number; p: number }[] = [];

  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = this.w;
    canvas.height = this.h;
    this.c = canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    const r = rng(5);
    const hues = ['#ccccff', '#ffd27a', '#9fe3b0', '#ff9f8f'];
    for (let i = 0; i < 7; i++) {
      this.flyers.push({ x: r() * this.w * 1.4, y: r() * this.h * 1.4 - this.h * 0.4, v: 18 + r() * 14, phase: r() * 6, hue: hues[i % hues.length] });
    }
    for (let i = 0; i < 40; i++) this.stars.push({ x: r() * this.w, y: r() * this.h, p: r() * 6 });
  }

  update(dt: number) {
    this.t += dt;
    const { c, w, h, t } = this;
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    for (const s of this.stars) {
      c.fillStyle = `rgba(255,255,255,${0.25 + 0.25 * Math.sin(t * 2 + s.p)})`;
      c.fillRect(s.x, s.y, 1, 1);
    }
    for (const f of this.flyers) {
      // drift down-left, wrap around
      f.x -= f.v * dt;
      f.y += f.v * 0.55 * dt;
      if (f.x < -30 || f.y > h + 30) { f.x = w + 20 + Math.random() * 60; f.y = -20 - Math.random() * h * 0.5; }
      this.drawFloppy(f.x, f.y, f.hue, Math.sin(t * 8 + f.phase));
    }
    this.texture.needsUpdate = true;
  }

  private drawFloppy(x: number, y: number, label: string, flap: number) {
    const c = this.c;
    // wings
    c.fillStyle = '#f2f2f2';
    const wy = 6 * flap;
    c.beginPath(); c.moveTo(x + 2, y + 6); c.lineTo(x - 10, y - 2 - wy); c.lineTo(x + 2, y + 10); c.fill();
    c.beginPath(); c.moveTo(x + 18, y + 6); c.lineTo(x + 30, y - 2 - wy); c.lineTo(x + 18, y + 10); c.fill();
    // disk body, shutter and label
    c.fillStyle = '#2b2b30';
    c.fillRect(x, y, 20, 20);
    c.fillStyle = '#b9b9c2';
    c.fillRect(x + 5, y, 10, 7);
    c.fillStyle = '#2b2b30';
    c.fillRect(x + 11, y + 1, 2, 5);
    c.fillStyle = label;
    c.fillRect(x + 3, y + 10, 14, 9);
  }
}

/** Vintage, distressed lettering matching the reference mug. */
export function mugLabelTexture() {
  return canvasTexture(1024, 1024, (c, w, h) => {
    const ceramic = '#f8f8f5';
    c.fillStyle = ceramic;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#161616';
    c.textAlign = 'center';
    c.textBaseline = 'middle';

    // Condensed block lettering, with a slight arch across the top line.
    const heading = "WORLD’S";
    c.font = '900 166px Impact, "Arial Black", sans-serif';
    const advances = [...heading].map((letter) => c.measureText(letter).width);
    const width = advances.reduce((a, b) => a + b, 0);
    c.save();
    c.translate(w / 2, 220);
    c.scale(810 / width, 1);
    let x = -width / 2;
    [...heading].forEach((letter, i) => {
      const center = x + advances[i] / 2;
      const offset = center / width;
      c.save();
      c.translate(center, 80 * offset * offset);
      c.rotate(offset * 0.2);
      c.fillText(letter, 0, 0);
      c.restore();
      x += advances[i];
    });
    c.restore();

    c.font = 'bold 72px Georgia, serif';
    c.fillText('★ ★ ★', w / 2, 355);
    // The middle word is reversed out of a slightly slanted black banner.
    c.save();
    c.translate(w / 2, 485);
    c.transform(1, -0.045, 0, 1, 0, 0);
    c.fillRect(-430, -95, 860, 190);
    c.fillStyle = ceramic;
    c.font = '900 145px Impact, "Arial Black", sans-serif';
    c.fillText('GREATEST', 0, 5, 810);
    c.restore();

    c.fillStyle = '#161616';
    c.font = '900 245px Impact, "Arial Black", sans-serif';
    c.fillText('DAD', w / 2, 730, 560);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(w / 2 + side * 370, 735);
      c.rotate(-side * 0.12);
      c.fillRect(-75, -12, 150, 10);
      c.fillRect(-75, 7, 150, 5);
      c.restore();
    }

    // Small chips in the ink give the same worn screen-print finish.
    const random = rng(83);
    for (let i = 0; i < 2100; i++) {
      const px = Math.floor(60 + random() * 904);
      const py = Math.floor(130 + random() * 730);
      const pixel = c.getImageData(px, py, 1, 1).data;
      c.fillStyle = pixel[0] < 100 ? ceramic : '#161616';
      // Keep wear inside printed regions, including the reversed lettering.
      if (pixel[0] < 100 || (py > 420 && py < 545 && px > 100 && px < 924)) {
        c.fillRect(px, py, 1 + random() * 4, 1 + random() * 6);
      }
    }
  });
}
