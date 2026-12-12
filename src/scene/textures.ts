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

export function notebookTexture() {
  return canvasTexture(300, 420, (c, w, h) => {
    c.fillStyle = '#7a2f24';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e9e2cf';
    c.fillRect(40, 60, w - 80, 110);
    c.fillStyle = '#1b1b1b';
    c.font = `26px ${FONT}`;
    c.fillText('PROJECTS', 58, 105);
    c.font = `15px ${FONT}`;
    c.fillText('AV-001 — AV-004', 58, 140);
    c.fillStyle = '#b8402e';
    c.fillRect(0, h - 40, w, 8);
  });
}

export function stickyTexture(text: string) {
  return canvasTexture(128, 128, (c, w, h) => {
    c.fillStyle = '#f3d65a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#3a3320';
    c.font = `18px ${FONT}`;
    text.split('\n').forEach((l, i) => c.fillText(l, 12, 34 + i * 24));
  });
}

export function cdCoverTexture(a: string, b: string, title: string) {
  return canvasTexture(256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.25)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(w * 0.62, h * 0.42, 60, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#f2ecdc';
    c.font = `22px ${FONT}`;
    c.fillText(title, 18, h - 22);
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
