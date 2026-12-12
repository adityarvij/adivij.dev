/** Tiny System 7-style icons (32×32), drawn as SVG so they stay crisp at any zoom. */
const svg = (body: string, size = 32) =>
  `<svg viewBox="0 0 32 32" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;

const parts = {
  hd: `
    <rect x="2" y="11" width="28" height="12" fill="#e0e0e0" stroke="#111" stroke-width="1.5"/>
    <rect x="2" y="23" width="28" height="3" fill="#a8a8a8" stroke="#111" stroke-width="1.5"/>
    <rect x="5" y="19" width="3" height="1.5" fill="#2bb24c"/>
    <rect x="20" y="16" width="7" height="1" fill="#777"/>
    <rect x="20" y="18" width="7" height="1" fill="#777"/>`,
  trash: `
    <rect x="7" y="9" width="18" height="20" fill="#e8e8e8" stroke="#111" stroke-width="1.5"/>
    <rect x="5" y="6" width="22" height="3" fill="#e8e8e8" stroke="#111" stroke-width="1.5"/>
    <rect x="13" y="3" width="6" height="3" fill="none" stroke="#111" stroke-width="1.5"/>
    <rect x="11" y="12" width="1.5" height="14" fill="#111"/>
    <rect x="15.25" y="12" width="1.5" height="14" fill="#111"/>
    <rect x="19.5" y="12" width="1.5" height="14" fill="#111"/>`,
  doc: `
    <path d="M7 3h13l6 6v20H7z" fill="#fff" stroke="#111" stroke-width="1.5"/>
    <path d="M20 3v6h6" fill="#d8d8d8" stroke="#111" stroke-width="1.5"/>
    <rect x="10" y="13" width="12" height="1.5" fill="#111"/>
    <rect x="10" y="17" width="12" height="1.5" fill="#111"/>
    <rect x="10" y="21" width="9" height="1.5" fill="#111"/>`,
  folder: `
    <path d="M3 8h10l2 3h14v16H3z" fill="#ccccff" stroke="#111" stroke-width="1.5"/>
    <rect x="3" y="12" width="26" height="1.5" fill="#111"/>`,
  note: `
    <rect x="5" y="5" width="22" height="22" fill="#fff" stroke="#111" stroke-width="1.5"/>
    <rect x="7" y="7" width="18" height="2" fill="#ccccff"/>
    <path d="M13 23V11l9-2v11" fill="none" stroke="#111" stroke-width="2"/>
    <rect x="9" y="21" width="5" height="4" fill="#111"/>
    <rect x="18" y="18" width="5" height="4" fill="#111"/>`,
  card: `
    <rect x="3" y="8" width="26" height="17" fill="#fff" stroke="#111" stroke-width="1.5"/>
    <rect x="6" y="12" width="7" height="7" fill="#ccccff" stroke="#111"/>
    <rect x="16" y="13" width="10" height="1.5" fill="#111"/>
    <rect x="16" y="17" width="8" height="1.5" fill="#111"/>`,
};

export type IconName = keyof typeof parts;
export const icon = (name: IconName, size = 32) => svg(parts[name], size);
