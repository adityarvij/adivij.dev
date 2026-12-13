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

  /**
   * Your own tracks. Put audio and cover files in public/music/ and list them here.
   * Time is read from the audio file automatically.
   */
  music: [
    {
      title: 'So Many Tears',
      artist: 'Nine Vicious',
      album: 'For Nothing',
      cover: '/music/for-nothing.jpg',
      src: '/music/so-many-tears.mp3',
    },
    {
      title: 'To Be Continued',
      artist: 'Nine Vicious',
      album: 'Sedition',
      cover: '/music/sedition.jpg',
      src: '/music/to-be-continued.mp3',
    },
    {
      title: 'Electric Feel',
      artist: 'Nine Vicious',
      album: 'Emotions',
      cover: '/music/electric-feel.jpg',
      src: '/music/electric-feel.mp3',
    },
    {
      title: 'Change',
      artist: 'OhSxnta',
      album: 'The Cure',
      cover: '/music/the-cure.jpg',
      src: '/music/change.mp3',
    },
    {
      title: 'Better Off Alone 2',
      artist: 'Izaya Tiji',
      album: 'Better Off Alone 2 - Single',
      cover: '/music/better-off-alone-2.jpg',
      src: '/music/better-off-alone-2.mp3',
    },
    {
      title: 'Bye Bye',
      artist: 'Izaya Tiji',
      album: 'Bye Bye - Single',
      cover: '/music/bye-bye.jpg',
      src: '/music/bye-bye.mp3',
    },
    {
      title: 'Gourmet',
      artist: 'Tezzus, Che & diamond*',
      album: 'RichPhønks - Single',
      cover: '/music/gourmet.jpg',
      src: '/music/gourmet.mp3',
    },
    {
      title: 'i kno u kno wat u did',
      artist: 'bleood',
      album: 'pain',
      cover: '/music/pain.jpg',
      src: '/music/i-kno-u-kno-wat-u-did.mp3',
    },
    {
      title: "HEDIS N PELLES (feat. Pz')",
      artist: 'diamond*',
      album: 'BLING SLIME VØL 1: HØSTED BY DJ HØLIDAY',
      cover: '/music/bling-slime-vol-1.jpg',
      src: '/music/hedis-n-pelles.mp3',
    },
  ] as { title: string; artist: string; album: string; cover?: string; src: string }[],
};
