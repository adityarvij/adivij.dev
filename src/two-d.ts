/**
 * The 2D version: the same desktop, full screen, no 3D.
 * Used on phones and tablets, with reduced motion, without WebGL, or with ?2d.
 */
import { createDesktop, SCREEN_PX } from './os/desktop';

const host = document.createElement('div');
host.id = 'flat';
document.getElementById('app')!.append(host);

const desktop = createDesktop({ onShutDown: () => desktop.boot(true) });
const el = desktop.element;
el.classList.add('on');
host.append(el);

/**
 * Big screens show the classic 640×480 desktop scaled to fit.
 * Small screens make the desktop fill the viewport, zoomed a little for touch.
 */
function layout() {
  const vw = innerWidth, vh = innerHeight;
  const roomy = vw >= 700 && vh >= 520;
  let s: number, w: number, h: number;
  if (roomy) {
    s = Math.min(vw / SCREEN_PX.w, vh / SCREEN_PX.h);
    w = SCREEN_PX.w;
    h = SCREEN_PX.h;
  } else {
    s = 1.15;
    w = Math.floor(vw / s);
    h = Math.floor(vh / s);
  }
  desktop.resize(w, h);
  el.style.transform = `scale(${s})`;
  el.style.left = `${(vw - w * s) / 2}px`;
  el.style.top = `${(vh - h * s) / 2}px`;
}
addEventListener('resize', layout);
layout();

desktop.boot();
document.getElementById('loading')!.classList.add('done');
