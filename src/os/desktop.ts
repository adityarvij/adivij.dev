import './os.css';
import { content } from '../content';
import { icon, type IconName } from './icons';
import { createMusicApp } from './music';
import { hasBooted, showBoot } from './boot';

/** Size of the desktop on the Mac's screen. The 2D version may use another size. */
export const SCREEN_PX = { w: 640, h: 480 };
const MENU_H = 21;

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

/** Drag helper with pointer capture, reporting deltas in desktop pixels. */
function onDrag(handle: HTMLElement, scaleOf: () => number, start: () => (dx: number, dy: number) => void) {
  handle.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const scale = scaleOf();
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
export function createDesktop(opts: { onShutDown: () => void; width?: number; height?: number }) {
  const root = el('div', 'os');
  const dims = { w: opts.width ?? SCREEN_PX.w, h: opts.height ?? SCREEN_PX.h };
  const deskH = () => dims.h - MENU_H;
  const applySize = () => { root.style.width = `${dims.w}px`; root.style.height = `${dims.h}px`; };
  applySize();
  // the desktop is scaled (CSS3D or CSS transform): convert on-screen pixels to desktop pixels
  const scaleOf = () => root.getBoundingClientRect().width / dims.w || 1;
  const desk = el('div', 'os-desk');

  /* ---------------- windows ---------------- */
  const windows = new Map<string, HTMLElement>();
  const onCloseFns = new Map<string, () => void>();
  let z = 10;
  let cascade = 0;

  const topWindow = () => [...windows.values()].sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0];
  const activate = (win: HTMLElement) => {
    windows.forEach((w) => w.classList.toggle('active', w === win));
    win.style.zIndex = String(++z);
  };
  const closeWindow = (id: string) => {
    onCloseFns.get(id)?.();
    onCloseFns.delete(id);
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
    opts: { variant?: 'metal'; onClose?: () => void } = {},
  ) {
    const existing = windows.get(id);
    if (existing) {
      existing.classList.remove('collapsed');
      return activate(existing);
    }

    size = { w: Math.min(size.w, dims.w - 8), h: Math.min(size.h, deskH() - 8) };
    const x = Math.max(4, Math.min(20 + cascade * 20, dims.w - size.w - 96));
    const y = Math.max(4, Math.min(12 + cascade * 18, deskH() - size.h - 8));
    cascade = (cascade + 1) % 6;

    const win = el('div', opts.variant === 'metal' ? 'os-win metal' : 'os-win');
    if (opts.onClose) onCloseFns.set(id, opts.onClose);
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
        Object.assign(s, { left: '4px', top: '4px', width: `${Math.max(160, dims.w - 92)}px`, height: `${deskH() - 10}px` });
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

    // classic windows get a bottom strip with a grow box; metal ones a corner grip
    const grow = el('div', opts.variant === 'metal' ? 'os-grip' : 'os-grow');
    if (opts.variant === 'metal') win.append(grow);
    else {
      const hbar = el('div', 'os-hbar');
      hbar.append(grow);
      win.append(hbar);
    }

    win.addEventListener('pointerdown', () => activate(win));
    onDrag(tb, scaleOf, () => {
      const left = win.offsetLeft, top = win.offsetTop;
      return (dx, dy) => {
        win.style.left = `${Math.max(40 - win.offsetWidth, Math.min(dims.w - 40, left + dx))}px`;
        win.style.top = `${Math.max(0, Math.min(deskH() - 19, top + dy))}px`;
      };
    });
    onDrag(grow, scaleOf, () => {
      const w = win.offsetWidth, h = win.offsetHeight;
      return (dx, dy) => {
        win.style.width = `${Math.max(160, Math.min(dims.w - win.offsetLeft, w + dx))}px`;
        win.style.height = `${Math.max(100, Math.min(deskH() - win.offsetTop, h + dy))}px`;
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

  let musicApp: ReturnType<typeof createMusicApp> | null = null;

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
      if (windows.has('music')) return openWindow('music', '', el('div'), { w: 0, h: 0 });
      const app = createMusicApp();
      musicApp = app;
      openWindow('music', 'music', app.element, { w: 600, h: 430 }, undefined, {
        variant: 'metal',
        onClose: () => { app.stop(); musicApp = null; },
      });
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
        { label: 'Restart', action: () => { closeAll(); showBoot(root); } }, { label: 'Shut Down', action: () => { closeAll(); opts.onShutDown(); } }],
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
  // phones already show the time in their own status bar
  const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 500;
  right.append(...(phone ? [] : [clock]), appIcon);
  bar.append(menusEl, right);
  if (!phone) {
    const tickClock = () => {
      clock.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    };
    tickClock();
    setInterval(tickClock, 15_000);
  }

  /* ---------------- desktop icons ---------------- */
  const deskIcon = (id: AppId, label: string, name: IconName, top: number): HTMLButtonElement => {
    const b = button('os-icon');
    b.innerHTML = icon(name);
    b.append(el('span', '', label));
    b.style.right = '6px';
    b.style.top = `${top}px`;
    b.addEventListener('click', () => apps[id]());
    desk.append(b);
    return b;
  };
  deskIcon('hd', 'Macintosh HD', 'hd', 6);
  (Object.keys(appIcons) as (keyof typeof appIcons)[]).forEach((id, i) => deskIcon(id, id, appIcons[id], 62 + i * 56));
  const trashIcon = deskIcon('trash', 'Trash', 'trash', deskH() - 56);

  root.append(desk, bar);

  return {
    element: root,
    closeMenu,
    closeAll,
    /** Open an app; for music, optionally show the album with this cover first. */
    open(app: AppId, arg?: { cover?: string }) {
      apps[app]();
      if (app === 'music' && arg?.cover) musicApp?.select(arg.cover);
    },
    /** Show the startup screen, unless it has played before (or `force`). */
    boot(force = false) {
      if (force || !hasBooted()) showBoot(root);
    },
    /** Change the desktop's size (used by the 2D version on resize). */
    resize(w: number, h: number) {
      dims.w = w;
      dims.h = h;
      applySize();
      trashIcon.style.top = `${deskH() - 56}px`;
    },
  };
}
