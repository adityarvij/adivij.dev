import './style.css';

/**
 * Pick the version to load. The 3D desk only loads on desktop-class devices;
 * everyone else gets the same desktop in 2D. Force either with ?2d or ?3d.
 */
const params = new URLSearchParams(location.search);
const touch = matchMedia('(pointer: coarse)').matches;
const small = innerWidth < 768 || innerHeight < 500;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const webgl = (() => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
})();

// phones and tablets get a quiet nudge toward the full desk
if (touch || small) document.getElementById('best-viewed')!.hidden = false;

const want3d = params.has('3d') || (!params.has('2d') && !touch && !small && !reduceMotion && webgl);
document.documentElement.dataset.mode = want3d ? '3d' : '2d';

if (want3d) void import('./three-app');
else void import('./two-d');
