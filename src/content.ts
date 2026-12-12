/**
 * Everything the site says lives here. Edit this file, not the components.
 */
export const content = {
  name: 'Aditya Vij',
  short: 'adi',
  tagline: "software engineer · backend & user systems · northeastern '27 · boston",

  resume: { pdf: '/resume.pdf', image: '/resume.jpg' },

  contact: [
    { label: 'email', value: 'vij.ad@northeastern.edu', href: 'mailto:vij.ad@northeastern.edu' },
    { label: 'github', value: 'github.com/adityarvij', href: 'https://github.com/adityarvij' },
    { label: 'linkedin', value: 'in/adivij', href: 'https://www.linkedin.com/in/adivij/' },
  ],

  projects: [
    {
      serial: 'AV-001',
      name: 'ApplyNEU',
      summary: 'Job-application automation platform for Northeastern students; 1,000+ applications sent.',
      stack: 'TypeScript, Node.js, PostgreSQL, Redis, Docker, Electron, React, Anthropic API',
      link: 'https://github.com/adityarvij/ApplyNEU',
    },
    {
      serial: 'AV-002',
      name: 'Eddie',
      summary: 'Offline Raspberry Pi privacy guard: filters DNS against 85K+ tracker domains at ~4µs per lookup.',
      stack: 'Python, scikit-learn, FastAPI, Ollama, nftables, SQLite, Raspberry Pi',
      link: 'https://github.com/adityarvij/eddie',
    },
  ],

  music: {
    mine: [] as { title: string; src: string }[],
    liked: [] as { title: string; embed: string }[],
  },
};
