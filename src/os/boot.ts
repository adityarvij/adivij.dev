import { icon, type IconName } from './icons';

const BOOTED_KEY = 'adi.booted';
const DURATION = 2200; // ms

export const hasBooted = () => {
  try { return localStorage.getItem(BOOTED_KEY) === '1'; } catch { return false; }
};

/** A soft, original startup chord (C major, lightly staggered). Quiet on purpose. */
function chime() {
  try {
    const ctx = new AudioContext();
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.05;
    master.connect(ctx.destination);
    [261.63, 329.63, 392.0, 523.25].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      const t0 = now + i * 0.035;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(1, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 2.4);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + 2.5);
    });
    setTimeout(() => void ctx.close(), 3000);
  } catch {
    /* no audio: boot silently */
  }
}

/**
 * Startup screen over the desktop: a welcome box, a progress bar and a row of
 * icons popping in. Click or press any key to skip. Remembered after the first run.
 */
export function showBoot(root: HTMLElement) {
  const overlay = document.createElement('div');
  overlay.className = 'os-boot';
  overlay.innerHTML = `
    <div class="os-welcome">
      ${icon('hd')}
      <strong>welcome to adi's desk</strong>
      <div class="os-progress"><div></div></div>
    </div>
    <div class="os-ext"></div>`;
  root.append(overlay);
  chime();

  const bar = overlay.querySelector<HTMLElement>('.os-progress div')!;
  const ext = overlay.querySelector<HTMLElement>('.os-ext')!;
  const exts: IconName[] = ['doc', 'folder', 'note', 'card', 'trash'];
  const start = performance.now();
  let raf = 0;
  let shown = 0;

  const finish = () => {
    cancelAnimationFrame(raf);
    root.removeEventListener('pointerdown', finish, true);
    root.removeEventListener('keydown', finish, true);
    try { localStorage.setItem(BOOTED_KEY, '1'); } catch { /* private mode */ }
    overlay.classList.add('done');
    setTimeout(() => overlay.remove(), 300);
  };

  const step = (now: number) => {
    const k = Math.min(1, (now - start) / DURATION);
    bar.style.width = `${k * 100}%`;
    while (shown < Math.floor(k * exts.length * 1.2) && shown < exts.length) {
      const s = document.createElement('span');
      s.innerHTML = icon(exts[shown++], 16);
      ext.append(s);
    }
    if (k < 1) raf = requestAnimationFrame(step);
    else setTimeout(finish, 250);
  };
  raf = requestAnimationFrame(step);
  root.addEventListener('pointerdown', finish, true);
  root.addEventListener('keydown', finish, true);
}
