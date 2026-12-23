// Single source of truth for the News section on the home page.
// Imported by the app (components/News.tsx) AND the build-time SEO prerender
// (scripts/prerender-seo.js), so it must stay plain data — no JSX / React imports.
//
// To add an item, just push an object onto `newsData` (order does not matter —
// the list is sorted by date, newest first, and clipped to MAX_NEWS_ITEMS).
//
//   date  : 'YYYY-MM-DD' (or 'YYYY-MM'). Required.
//   title : one short line. Required.
//   href  : optional link. External URLs open in a new tab; internal paths
//           ('/projects/...') navigate inside the site.
//   image : optional photo. The row opens it full-screen in a lightbox.
//           Ignored when `href` is set — a link always wins.

/** Only the newest N items are rendered; older entries stay here as an archive. */
export const MAX_NEWS_ITEMS = 10;

export const newsData = [
  {
    date: '2026-12-22',
    title: 'Won the Grand Prize (Challenge ATOM大賞) at Challenge ATOM with KUPAC\'s patch-applying robot, PatchAssist.',
    image: '/images/news/challenge-atom-2026.jpg',
  },
  {
    date: '2026-11-14',
    title: 'Attended the mid-term review meeting of the AIST "Kakusei" Project (覚醒プロジェクト 中間報告会).',
    image: '/images/news/kakusei-midterm-2026.jpg',
  },
  {
    date: '2026-11-10',
    title: 'Attended CoRL 2026 and presented the S2A2 poster.',
    image: '/images/news/corl2026.jpg',
  },
  {
    date: '2026-11-07',
    title: 'Joined GENIAC-PRIZE as a team leader.',
    href: 'https://geniac-prize.nedo.go.jp/theme2/leader/',
  },
  {
    date: '2026-10-31',
    title: 'Competed in the NVIDIA AlpaSim E2E Closed Loop Challenge 2026 as Team HogeHoge.',
    href: 'https://huggingface.co/spaces/nvidia/AlpasimE2EClosedLoopChallenge2026',
  },
  {
    date: '2026-09-19',
    title: 'Gave a talk at iHR 2026 on building a VLA evaluation platform at KUPAC.',
    href: 'https://www.i-homerobotics.org/activity/iHR15',
  },
  {
    date: '2026-09-13',
    title: 'Participated in Catch Robo Battle Contest 2026 and received the Judges\' Special Award.',
    image: '/images/catchrobo2026.jpg',
  },
  {
    date: '2026-09-05',
    title:
      'S2A2 was accepted to CoRL 2026 (Conference on Robot Learning).',
    href: '/projects/s2a2',
  },
  {
    date: '2026-09-03',
    title:
      'Presented at RSJ 2026 (第44回日本ロボット学会学術講演会, Kanazawa University) — adapting VLAs to environment changes with a latent world model.',
    image: '/images/news/rsj2026.jpg',
  },
  {
    date: '2026-07-11',
    title: '関西フィジカル AI若手交流会 — Gave a talk on imitation learning and robot audition.',
    image: '/images/news/kansai-wakate-2026.jpg',
  },
  {
    date: '2026-03-23',
    title:
      'Graduated from the Department of Physics and Engineering (物理工学科), Faculty of Engineering, Kyoto University — B.Eng.',
    image: '/images/news/kyoto-u-degree.jpg',
  },
  {
    date: '2026-02-18',
    title:
      'Panel speaker at the 20th Kyoto University ICT Innovation, hosted by the Informatics Alumni Association.',
    href: 'https://www.alumni.i.kyoto-u.ac.jp/ict-innovation-20th',
  },
];

/** Newest first, clipped to MAX_NEWS_ITEMS. */
export const latestNews = [...newsData]
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  .slice(0, MAX_NEWS_ITEMS);
