/**
 * Clickable areas on the resume page shown on the desk (public/resume.jpg).
 * Copied from the link annotations in public/resume.pdf, in PDF points
 * (page is 612 × 792, origin bottom-left). Update these when the resume changes.
 */
const PAGE = { w: 612, h: 792 };

const LINKS: { url: string; rect: [x1: number, y1: number, x2: number, y2: number] }[] = [
  { url: 'mailto:vij.ad@northeastern.edu', rect: [212.638, 717.676, 323.639, 731.416] },
  { url: 'https://github.com/adityarvij', rect: [329.331, 717.676, 424.906, 731.416] },
  { url: 'https://www.linkedin.com/in/adivij/', rect: [430.599, 717.676, 467.256, 731.416] },
  { url: 'https://github.com/adityarvij/ApplyNEU', rect: [45.803, 258.743, 94.725, 274.485] },
  { url: 'https://github.com/adityarvij/eddie', rect: [45.803, 178.557, 73.555, 194.099] },
];

/** u, v are texture coordinates on the page (0..1, v = 0 at the bottom). */
export function resumeLinkAt(u: number, v: number): string | null {
  const x = u * PAGE.w, y = v * PAGE.h, pad = 2;
  const hit = LINKS.find(({ rect: [x1, y1, x2, y2] }) => x >= x1 - pad && x <= x2 + pad && y >= y1 - pad && y <= y2 + pad);
  return hit?.url ?? null;
}

export function openLink(url: string) {
  if (url.startsWith('mailto:')) location.href = url;
  else window.open(url, '_blank', 'noopener');
}
