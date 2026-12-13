import { content } from '../content';
import { setLevelSource, setNowPlaying } from './nowPlaying';

type Track = (typeof content.music)[number] & { seconds?: number };

const MIN_ROWS = 10;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function btn(cls: string, html: string, label: string) {
  const b = el('button', cls);
  b.type = 'button';
  b.innerHTML = html;
  b.setAttribute('aria-label', label);
  return b;
}

const glyph = (d: string, w = 14, h = 12) =>
  `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
const G = {
  prev: glyph('M7 0v12L0 6zM14 0v12L7 6z'),
  next: glyph('M0 0v12l7-6zM7 0v12l7-6z'),
  play: glyph('M2 0v12l10-6z', 12, 12),
  pause: glyph('M1 0h4v12H1zM7 0h4v12H7z', 12, 12),
  plus: glyph('M5 0h2v5h5v2H7v5H5V7H0V5h5z', 12, 12),
  shuffle: glyph('M0 2h3l6 8h3V8l2 3-2 3v-2H8L2 4H0zM0 10h2l2-3 1 1.4L3 12H0zM8 2h4V0l2 3-2 3V4H9L7.6 6 6.6 4.6z', 14, 14),
  repeat: glyph('M2 4h9V2l3 3-3 3V6H4v3H2zM12 8h-2v2H3V8L0 11l3 3v-2h9z', 14, 14),
  eject: glyph('M6 0l6 7H0zM0 9h12v3H0z', 12, 12),
  left: glyph('M6 0v10L0 5z', 6, 10),
  right: glyph('M0 0v10l6-5z', 6, 10),
  note: glyph('M4 1l8-1v8.5a2 2 0 1 1-1.5-1.9V2.5L5.5 3v7a2 2 0 1 1-1.5-1.9z', 12, 12),
};

const fmt = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '');

/** A brushed-metal music player in the style of early-2000s jukebox apps. */
export function createMusicApp() {
  const tracks: Track[] = content.music.map((t) => ({ ...t }));

  const audio = new Audio();
  let query = '';
  let current: Track | null = null;
  let sel = 0; // cover shown in the middle of the flow
  let shuffle = false;
  let repeat = false;

  const root = el('div', 'it');

  /* ---------- top: transport, display, search ---------- */
  const top = el('div', 'it-top');

  const transport = el('div', 'it-transport');
  const buttons = el('div', 'it-buttons');
  const prev = btn('it-round', G.prev, 'Previous');
  const play = btn('it-round big', G.play, 'Play');
  const next = btn('it-round', G.next, 'Next');
  buttons.append(prev, play, next);
  const volume = el('input', 'it-volume');
  Object.assign(volume, { type: 'range', min: '0', max: '1', step: '0.01', value: '0.8' });
  volume.setAttribute('aria-label', 'Volume');
  audio.volume = 0.8;
  volume.addEventListener('input', () => { audio.volume = +volume.value; });
  transport.append(buttons, volume);

  const lcd = el('div', 'it-lcd');
  const line1 = el('div', 'it-lcd-1');
  const line2 = el('div', 'it-lcd-2');
  const progress = el('div', 'it-progress');
  const elapsed = el('span');
  const barOuter = el('div', 'it-bar');
  const barFill = el('div');
  const remaining = el('span');
  barOuter.append(barFill);
  progress.append(elapsed, barOuter, remaining);
  lcd.append(line1, line2, progress);

  const searchWrap = el('label', 'it-search');
  const search = el('input');
  search.type = 'search';
  search.addEventListener('input', () => { query = search.value.toLowerCase(); render(); });
  searchWrap.append(search, el('span', '', 'Search'));

  top.append(transport, lcd, searchWrap);

  /* ---------- main: source list + song list ---------- */
  const main = el('div', 'it-main');

  const sourcePanel = el('div', 'it-source');
  sourcePanel.append(el('div', 'it-colhead center', 'Source'));
  const library = btn('selected', `${G.note}<span>Library</span>`, 'Library');
  sourcePanel.append(library);

  const list = el('div', 'it-list');

  // cover flow: covers in perspective over a black stage, caption, and a scroller
  const flow = el('div', 'cf');
  flow.tabIndex = 0;
  flow.setAttribute('aria-label', 'Albums');
  const stage = el('div', 'cf-stage');
  const caption = el('div', 'cf-caption');
  const capTitle = el('strong');
  const capSub = el('span');
  caption.append(capTitle, capSub);
  const scroller = el('div', 'cf-scroll');
  const flowPrev = btn('cf-arrow', G.left, 'Previous album');
  const flowNext = btn('cf-arrow', G.right, 'Next album');
  const range = el('input', 'cf-range');
  range.type = 'range';
  range.min = '0';
  range.setAttribute('aria-label', 'Browse albums');
  scroller.append(flowPrev, range, flowNext);
  flow.append(stage, caption, scroller);

  const head = el('div', 'it-colhead it-cols');
  ['', 'Name', 'Time', 'Artist', 'Album'].forEach((h) => {
    const c = el('span', h === 'Artist' ? 'sorted' : '', h);
    head.append(c);
  });
  const rows = el('div', 'it-rows');
  list.append(flow, head, rows);
  main.append(sourcePanel, list);

  /* ---------- bottom bar ---------- */
  const bottom = el('div', 'it-bottom');
  const add = btn('it-sq', G.plus, 'Add playlist');
  add.disabled = true;
  const shuffleBtn = btn('it-sq', G.shuffle, 'Shuffle');
  const repeatBtn = btn('it-sq', G.repeat, 'Repeat');
  const status = el('span', 'it-status');
  const eject = btn('it-sq', G.eject, 'Eject');
  eject.disabled = true;
  shuffleBtn.addEventListener('click', () => { shuffle = !shuffle; shuffleBtn.classList.toggle('on', shuffle); });
  repeatBtn.addEventListener('click', () => { repeat = !repeat; repeatBtn.classList.toggle('on', repeat); });
  bottom.append(add, shuffleBtn, repeatBtn, status, eject);

  root.append(top, main, bottom);

  /* ---------- behaviour ---------- */
  const visible = () =>
    tracks.filter((t) => !query || `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(query));

  function render() {
    const vis = visible();
    sel = Math.max(0, Math.min(sel, vis.length - 1));
    renderFlow(vis);

    rows.replaceChildren();
    vis.forEach((t, i) => {
      const r = el('button', 'it-row it-cols');
      r.type = 'button';
      r.classList.toggle('selected', t === current);
      r.append(
        el('span', 'chk', '✓'),
        el('span', '', `${t === current ? '▸ ' : ''}${t.title}`),
        el('span', 'num', t.seconds ? fmt(t.seconds) : ''),
        el('span', '', t.artist),
        el('span', '', t.album),
      );
      r.addEventListener('click', () => { sel = i; playTrack(t); });
      rows.append(r);
    });
    for (let i = vis.length; i < MIN_ROWS; i++) rows.append(el('div', 'it-row it-cols'));

    const n = vis.length;
    const total = vis.reduce((sum, t) => sum + (t.seconds ?? 0), 0);
    status.textContent = `${n} song${n === 1 ? '' : 's'}${total ? `, ${fmt(total)} total time` : ''}`;
    if (!current) idle();
  }

  function renderFlow(vis: Track[]) {
    stage.replaceChildren();
    vis.forEach((t, i) => {
      const off = i - sel;
      if (Math.abs(off) > 8) return;
      const c = btn('cf-cover', '', `${t.title}${t.album ? `, ${t.album}` : ''}`);
      if (t.cover) {
        const img = el('img');
        img.src = t.cover;
        img.alt = '';
        c.append(img);
      } else {
        c.classList.add('blank');
        c.innerHTML = G.note;
      }
      const x = off === 0 ? 0 : Math.sign(off) * (62 + Math.abs(off) * 20);
      c.style.transform = off === 0
        ? 'translateX(-50%) translateZ(30px)'
        : `translateX(calc(-50% + ${x}px)) rotateY(${off < 0 ? 62 : -62}deg)`;
      c.style.zIndex = String(100 - Math.abs(off));
      // clicking any cover brings it to the middle and plays it
      c.addEventListener('click', () => { sel = i; playTrack(t); });
      stage.append(c);
    });
    const t = vis[sel];
    capTitle.textContent = t?.title ?? '';
    capSub.textContent = t ? t.artist || t.album : '';
    range.max = String(Math.max(0, vis.length - 1));
    range.value = String(sel);
    range.disabled = flowPrev.disabled = flowNext.disabled = vis.length < 2;
  }

  const moveFlow = (d: number) => { sel += d; render(); };
  flowPrev.addEventListener('click', () => moveFlow(-1));
  flowNext.addEventListener('click', () => moveFlow(1));
  range.addEventListener('input', () => { sel = +range.value; render(); });
  flow.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') moveFlow(-1);
    else if (e.key === 'ArrowRight') moveFlow(1);
    else if (e.key === 'Enter') { const t = visible()[sel]; if (t) playTrack(t); }
  });

  function idle() {
    line1.textContent = 'music';
    line2.textContent = tracks.length ? `${tracks.length} song${tracks.length === 1 ? '' : 's'}` : 'no songs yet';
    progress.hidden = true;
  }

  // route the audio through an analyser so the desk lamp can pulse to the bass
  let ctx: AudioContext | null = null;
  function ensureAudioGraph() {
    if (ctx) { void ctx.resume(); return; }
    ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.75;
    ctx.createMediaElementSource(audio).connect(analyser);
    analyser.connect(ctx.destination);
    const bins = new Uint8Array(analyser.frequencyBinCount);
    setLevelSource(() => {
      if (audio.paused) return 0;
      analyser.getByteFrequencyData(bins);
      let sum = 0;
      for (let i = 1; i < 8; i++) sum += bins[i];
      return sum / (7 * 255);
    });
  }

  function playTrack(t: Track) {
    ensureAudioGraph();
    current = t;
    line1.textContent = t.title;
    line2.textContent = [t.artist, t.album].filter(Boolean).join(' — ');
    audio.src = t.src;
    void audio.play();
    progress.hidden = false;
    render();
  }

  function step(dir: 1 | -1) {
    const vis = visible();
    if (!vis.length) return;
    let n: number;
    if (shuffle) n = Math.floor(Math.random() * vis.length);
    else {
      const i = current ? vis.indexOf(current) : -1;
      n = i + dir;
      if (n >= vis.length) { if (!repeat) return; n = 0; }
      n = (n + vis.length) % vis.length;
    }
    sel = n;
    playTrack(vis[n]);
  }

  play.addEventListener('click', () => {
    if (!current) { const t = visible()[sel]; return t ? playTrack(t) : undefined; }
    if (audio.paused) void audio.play(); else audio.pause();
  });
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));

  const syncPlay = () => {
    const playing = !audio.paused;
    setNowPlaying({ cover: current?.cover ?? null, playing });
    play.innerHTML = playing ? G.pause : G.play;
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  };
  audio.addEventListener('play', syncPlay);
  audio.addEventListener('pause', syncPlay);
  audio.addEventListener('timeupdate', () => {
    elapsed.textContent = fmt(audio.currentTime);
    remaining.textContent = audio.duration ? `-${fmt(audio.duration - audio.currentTime)}` : '';
    barFill.style.width = audio.duration ? `${(audio.currentTime / audio.duration) * 100}%` : '0';
  });
  audio.addEventListener('ended', () => step(1));

  // fill in the Time column from each file's metadata
  tracks.forEach((t) => {
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.addEventListener('loadedmetadata', () => { t.seconds = probe.duration; render(); });
    probe.src = t.src;
  });

  render();

  return {
    element: root,
    /** Bring the song with this cover to the middle of the cover flow (without playing it). */
    select(cover: string) {
      const i = visible().findIndex((t) => t.cover === cover);
      if (i >= 0) { sel = i; render(); }
    },
    stop() {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      setLevelSource(() => 0);
      setNowPlaying({ cover: null, playing: false });
      void ctx?.close();
    },
  };
}
