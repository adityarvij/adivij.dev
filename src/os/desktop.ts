import './os.css';
import { content } from '../content';
import { icon, type IconName } from './icons';

export const SCREEN_PX = { w: 640, h: 480 };
const MENU_H = 21;
const DESK_H = SCREEN_PX.h - MENU_H;

type AppId = 'hd' | 'trash' | 'resume' | 'projects' | 'music' | 'contact';
type MenuItem = '-' | { label: string; action?: () => void; disabled?: boolean | (() => boolean); checked?: boolean };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function button(cls: string, label = '') {
  const b = el('button', cls, label);
  b.type = 'button';
  return b;
}

function link(text: string, href: string) {
  const a = el('a', '', text);
  a.href = href;
  if (!href.startsWith('mailto:')) { a.target = '_blank'; a.rel = 'noopener'; }
  return a;
}

/** The desktop is scaled by CSS3D: convert on-screen pixels to desktop pixels. */
function screenScale(root: HTMLElement) {
  return root.getBoundingClientRect().width / SCREEN_PX.w || 1;
}

/** Drag helper with pointer capture, reporting deltas in desktop pixels. */
function onDrag(handle: HTMLElement, root: HTMLElement, start: () => (dx: number, dy: number) => void) {
  handle.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const scale = screenScale(root);
    const x0 = e.clientX, y0 = e.clientY;
    const apply = start();
    handle.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => apply((ev.clientX - x0) / scale, (ev.clientY - y0) / scale);
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
  });
}

/** A System 7-style desktop: menu bar with dropdowns, desktop icons, and Finder-like windows. */
export function createDesktop(opts: { onShutDown: () => void }) {
  const root = el('div', 'os');
  const desk = el('div', 'os-desk');

  /* ---------------- windows ---------------- */
  const windows = new Map<string, HTMLElement>();
  let z = 10;
  let cascade = 0;

  const topWindow = () => [...windows.values()].sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0];
  const activate = (win: HTMLElement) => {
    windows.forEach((w) => w.classList.toggle('active', w === win));
    win.style.zIndex = String(++z);
  };
  const closeWindow = (id: string) => {
    windows.get(id)?.remove();
    windows.delete(id);
    const top = topWindow();
    if (top) activate(top);
  };
  const closeAll = () => [...windows.keys()].forEach(closeWindow);

  function openWindow(
    id: string,
    title: string,
    body: HTMLElement,
    size: { w: number; h: number },
    info?: (string | HTMLElement)[],
  ) {
    const existing = windows.get(id);
    if (existing) {
      existing.classList.remove('collapsed');
      return activate(existing);
    }

    const x = Math.min(20 + cascade * 20, SCREEN_PX.w - size.w - 96);
    const y = Math.min(12 + cascade * 18, DESK_H - size.h - 8);
    cascade = (cascade + 1) % 6;

    const win = el('div', 'os-win');
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', title);
    Object.assign(win.style, { left: `${x}px`, top: `${y}px`, width: `${size.w}px`, height: `${size.h}px` });

    // title bar: close box, title, zoom box, collapse box
    const tb = el('div', 'os-title');
    const close = button('os-box close');
    close.setAttribute('aria-label', `Close ${title}`);
    close.addEventListener('click', () => closeWindow(id));
    const zoom = button('os-box zoom');
    zoom.setAttribute('aria-label', 'Zoom');
    let saved: string[] | null = null;
    zoom.addEventListener('click', () => {
      const s = win.style;
      if (saved) { [s.left, s.top, s.width, s.height] = saved; saved = null; }
      else {
        saved = [s.left, s.top, s.width, s.height];
        Object.assign(s, { left: '4px', top: '4px', width: `${SCREEN_PX.w - 92}px`, height: `${DESK_H - 10}px` });
      }
    });
    const shade = button('os-box shade');
    shade.setAttribute('aria-label', 'Collapse');
    shade.addEventListener('click', () => win.classList.toggle('collapsed'));
    tb.append(close, el('span', '', title), zoom, shade);
    win.append(tb);

    if (info) {
      const bar = el('div', 'os-info');
      info.forEach((part) => bar.append(typeof part === 'string' ? el('span', '', part) : part));
      win.append(bar);
    }
    win.append(body);

    const hbar = el('div', 'os-hbar');
    const grow = el('div', 'os-grow');
    hbar.append(grow);
    win.append(hbar);

    win.addEventListener('pointerdown', () => activate(win));
    onDrag(tb, root, () => {
      const left = win.offsetLeft, top = win.offsetTop;
      return (dx, dy) => {
        win.style.left = `${Math.max(40 - win.offsetWidth, Math.min(SCREEN_PX.w - 40, left + dx))}px`;
        win.style.top = `${Math.max(0, Math.min(DESK_H - 19, top + dy))}px`;
      };
    });
    onDrag(grow, root, () => {
      const w = win.offsetWidth, h = win.offsetHeight;
      return (dx, dy) => {
        win.style.width = `${Math.max(160, Math.min(SCREEN_PX.w - win.offsetLeft, w + dx))}px`;
        win.style.height = `${Math.max(100, Math.min(DESK_H - win.offsetTop, h + dy))}px`;
      };
    });

    desk.append(win);
    windows.set(id, win);
    activate(win);
  }

  /** A grid of icons inside a Finder window. */
  function iconGrid(items: { label: string; icon: IconName; open: () => void }[]) {
    const grid = el('div', 'os-body os-grid');
    items.forEach((it) => {
      const b = button('os-icon');
      b.innerHTML = icon(it.icon);
      b.append(el('span', '', it.label));
      b.addEventListener('click', it.open);
      grid.append(b);
    });
    return grid;
  }

  /* ---------------- apps ---------------- */
  const appIcons: Record<Exclude<AppId, 'hd' | 'trash'>, IconName> = {
    resume: 'doc',
    projects: 'folder',
    music: 'note',
    contact: 'card',
  };

  const apps: Record<AppId, () => void> = {
    hd() {
      const items = (Object.keys(appIcons) as (keyof typeof appIcons)[]).map((id) => ({
        label: id, icon: appIcons[id], open: () => apps[id](),
      }));
      openWindow('hd', 'Macintosh HD', iconGrid(items), { w: 340, h: 150 }, [`${items.length} items`, '38.4 MB available']);
    },

    trash() {
      openWindow('trash', 'Trash', el('div', 'os-body'), { w: 240, h: 120 }, ['0 items', '0K in Trash']);
    },

    resume() {
      const body = el('div', 'os-body flush');
      const img = el('img');
      img.src = content.resume.image;
      img.alt = `Resume of ${content.name}`;
      body.append(img);
      const dl = link('download pdf', content.resume.pdf);
      dl.setAttribute('download', 'Aditya_Vij_Resume.pdf');
      openWindow('resume', 'resume', body, { w: 400, h: 420 }, ['resume.pdf', dl]);
    },

    projects() {
      const items = content.projects.map((p) => ({ label: p.name, icon: 'doc' as const, open: () => openProject(p) }));
      openWindow('projects', 'projects', iconGrid(items), { w: 280, h: 150 }, [`${items.length} items`, '']);
    },

    music() {
      const body = el('div', 'os-body');
      const section = (title: string, empty: boolean) => {
        body.append(el('h2', '', title));
        if (empty) body.append(el('p', 'os-dim', 'coming soon'));
      };
      section('my tracks', content.music.mine.length === 0);
      content.music.mine.forEach((t) => {
        body.append(el('p', '', t.title));
        const audio = el('audio');
        audio.controls = true;
        audio.src = t.src;
        body.append(audio);
      });
      section('songs i like', content.music.liked.length === 0);
      content.music.liked.forEach((t) => {
        const f = el('iframe');
        f.src = t.embed;
        f.title = t.title;
        f.width = '100%';
        f.height = '80';
        f.style.border = '0';
        f.loading = 'lazy';
        body.append(f);
      });
      openWindow('music', 'music', body, { w: 300, h: 220 });
    },

    contact() {
      const body = el('div', 'os-body');
      const kv = el('div', 'os-kv');
      content.contact.forEach((c) => kv.append(el('span', 'os-dim', c.label), link(c.value, c.href)));
      body.append(kv);
      openWindow('contact', 'contact', body, { w: 300, h: 130 });
    },
  };

  function openProject(p: (typeof content.projects)[number]) {
    const body = el('div', 'os-body');
    body.append(el('h2', '', p.name), el('p', '', p.summary));
    if (p.link) {
      const lp = el('p');
      lp.append(link(p.link.replace(/^https?:\/\//, ''), p.link));
      body.append(lp);
    }
    if (p.stack) body.append(el('p', 'os-dim', p.stack));
    openWindow(`project-${p.serial}`, p.name.toLowerCase(), body, { w: 320, h: 210 }, [p.serial, '']);
  }

  function about() {
    const body = el('div', 'os-body');
    body.append(el('h2', '', content.name), el('p', '', content.tagline), el('p', 'os-dim', 'built with three.js'));
    openWindow('about', 'About This Desktop', body, { w: 300, h: 150 });
  }

  /* ---------------- menu bar ---------------- */
  const bar = el('div', 'os-menubar');
  const menusEl = el('div', 'os-menus');
  const hasWindows = () => windows.size > 0;
  const appEntries = (Object.keys(appIcons) as (keyof typeof appIcons)[]).map(
    (id): MenuItem => ({ label: id, action: () => apps[id]() }),
  );

  const menus: { title: string; items: MenuItem[] }[] = [
    { title: content.short, items: [{ label: 'About This Desktop…', action: about }, '-', ...appEntries] },
    {
      title: 'File',
      items: [
        { label: 'New Folder', disabled: true },
        { label: 'Open', disabled: true },
        { label: 'Print', disabled: true },
        { label: 'Close Window', action: () => { const t = topWindow(); if (t) closeWindow([...windows].find(([, w]) => w === t)![0]); }, disabled: () => !hasWindows() },
        '-',
        { label: 'Get Info', disabled: true },
        { label: 'Download Resume', action: () => {
          const a = link('', content.resume.pdf);
          a.setAttribute('download', 'Aditya_Vij_Resume.pdf');
          a.click();
        } },
      ],
    },
    {
      title: 'Edit',
      items: [{ label: 'Undo', disabled: true }, '-', { label: 'Cut', disabled: true }, { label: 'Copy', disabled: true },
        { label: 'Paste', disabled: true }, { label: 'Clear', disabled: true }, { label: 'Select All', disabled: true },
        '-', { label: 'Show Clipboard', disabled: true }],
    },
    {
      title: 'View',
      items: [{ label: 'by Small Icon', disabled: true }, { label: 'by Icon', checked: true }, { label: 'by Name', disabled: true },
        { label: 'by Date', disabled: true }],
    },
    {
      title: 'Label',
      items: [{ label: 'None', checked: true }, '-', ...['Essential', 'Hot', 'In Progress', 'Cool', 'Personal', 'Project 1', 'Project 2']
        .map((label): MenuItem => ({ label, disabled: true }))],
    },
    {
      title: 'Special',
      items: [{ label: 'Clean Up Desktop', disabled: true }, { label: 'Empty Trash', disabled: true }, '-',
        { label: 'Restart', action: closeAll }, { label: 'Shut Down', action: () => { closeAll(); opts.onShutDown(); } }],
    },
  ];

  let openIndex = -1;
  let dropdown: HTMLElement | null = null;
  const titles: HTMLButtonElement[] = [];

  function closeMenu() {
    dropdown?.remove();
    dropdown = null;
    titles[openIndex]?.classList.remove('open');
    openIndex = -1;
  }

  function openMenu(i: number) {
    closeMenu();
    openIndex = i;
    const t = titles[i];
    t.classList.add('open');
    dropdown = el('div', 'os-dropdown');
    dropdown.setAttribute('role', 'menu');
    dropdown.style.left = `${t.offsetLeft}px`;
    menus[i].items.forEach((item) => {
      if (item === '-') return dropdown!.append(el('hr'));
      const b = button(item.checked ? 'check' : '', item.label);
      b.setAttribute('role', 'menuitem');
      b.disabled = typeof item.disabled === 'function' ? item.disabled() : !!item.disabled;
      b.addEventListener('click', () => { closeMenu(); item.action?.(); });
      dropdown!.append(b);
    });
    root.append(dropdown);
  }

  menus.forEach((m, i) => {
    const t = button('os-menu-title', m.title);
    t.setAttribute('aria-haspopup', 'menu');
    t.addEventListener('click', () => (openIndex === i ? closeMenu() : openMenu(i)));
    t.addEventListener('pointerenter', () => { if (openIndex !== -1 && openIndex !== i) openMenu(i); });
    titles.push(t);
    menusEl.append(t);
  });

  root.addEventListener('pointerdown', (e) => {
    const target = e.target as HTMLElement;
    if (openIndex !== -1 && !target.closest('.os-dropdown, .os-menu-title')) closeMenu();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openIndex !== -1) { closeMenu(); e.stopPropagation(); }
  });

  const right = el('div', 'os-menubar-right');
  const clock = el('span');
  const appIcon = el('span', 'os-appicon');
  appIcon.innerHTML = icon('hd', 16);
  right.append(clock, appIcon);
  bar.append(menusEl, right);
  const tickClock = () => {
    clock.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };
  tickClock();
  setInterval(tickClock, 15_000);

  /* ---------------- desktop icons ---------------- */
  const deskIcon = (id: AppId, label: string, name: IconName, top: number) => {
    const b = button('os-icon');
    b.innerHTML = icon(name);
    b.append(el('span', '', label));
    b.style.right = '6px';
    b.style.top = `${top}px`;
    b.addEventListener('click', () => apps[id]());
    desk.append(b);
  };
  deskIcon('hd', 'Macintosh HD', 'hd', 6);
  (Object.keys(appIcons) as (keyof typeof appIcons)[]).forEach((id, i) => deskIcon(id, id, appIcons[id], 62 + i * 56));
  deskIcon('trash', 'Trash', 'trash', DESK_H - 56);

  root.append(desk, bar);

  return { element: root, open: (app: AppId) => apps[app](), closeMenu };
}
