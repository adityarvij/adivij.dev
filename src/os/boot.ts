import { icon, type IconName } from './icons';

const BOOTED_KEY = 'adi.booted';
const DURATION = 2200; // ms

export const hasBooted = () => {
  try { return localStorage.getItem(BOOTED_KEY) === '1'; } catch { return false; }
};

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
      <strong>welcome to adivij.dev</strong>
      <div class="os-progress"><div></div></div>
    </div>
    <div class="os-ext"></div>`;
  root.append(overlay);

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
