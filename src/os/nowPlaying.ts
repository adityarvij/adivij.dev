/**
 * What the music app is playing, shared with the 3D desk
 * (the lamp pulses to the bass and the top CD shows the current cover).
 */
export type NowPlaying = { cover: string | null; playing: boolean };

let state: NowPlaying = { cover: null, playing: false };
let levelSource: () => number = () => 0;
const listeners = new Set<(s: NowPlaying) => void>();

export function setNowPlaying(next: NowPlaying) {
  if (next.cover === state.cover && next.playing === state.playing) return;
  state = next;
  listeners.forEach((l) => l(state));
}

export function onNowPlaying(listener: (s: NowPlaying) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Low-frequency loudness of the current song, 0..1 (0 when nothing plays). */
export function musicLevel() {
  return levelSource();
}

export function setLevelSource(fn: () => number) {
  levelSource = fn;
}
