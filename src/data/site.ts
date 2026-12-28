// All visible content for thelemondrop.agency lives here.
//
// Assumptions (mirrored in DESIGN.md and the hand-off; replace before launch):
// - Production URL is `https://thelemondrop.agency`. The email `hello@lemondrop.studio` is still a placeholder.
// - Founder bio is drafted from what we know (Kareem Fahmy, computer science, technical support
//   for production software, Cairo). Review the wording.
// - Saeid Rabie and L'Arrêt are real (client work, imagery captured from the live sites). Every other project below
//   is a FICTIONAL placeholder (`placeholder: true`): invented names, briefs and
//   outcomes that show the format. Replace them with real work, real imagery and real results.
// - The engagement steps on /studio describe a sensible default process, not a published policy.
// - Social links are empty until real profiles are added.

export type Part = 'block' | 'step' | 'drop';

export type Project = {
  slug: string;
  title: string;
  client: string;
  sector: string;
  year: number;
  services: string[];
  summary: string;
  palette: [string, string, string]; // ground, drop, parts
  layout: 'tilt' | 'tower' | 'row' | 'sunrise';
  context: string;
  idea: string;
  craft: { kind: 'palette' | 'flow' | 'layout' | 'shot'; caption: string; steps?: string[]; labels?: string[]; src?: string; alt?: string }[];
  outcome: string;
  placeholder?: boolean;
  url?: string; // the live site
  // Real imagery. Without it the generated cover (KitCover) stands in.
  // cover: 4:3 at 2400x1800. home: optional full-screen image for the home reel, 16:10 at 2400x1500,
  // clean imagery without site UI (falls back to cover).
  // focus: where the subject sits in the home image (CSS object-position), so phones crop to it.
  media?: { cover: string; home?: string; focus?: string; coverAlt: string; intro?: string };
};

export const site = {
  name: 'LemonDrop',
  role: 'Digital solutions studio',
  url: 'https://thelemondrop.agency',
  description:
    'LemonDrop is a digital studio in Cairo. We plan, design and engineer websites, online stores, apps and the systems behind them, for clients anywhere.',
  email: 'hello@lemondrop.studio',
  city: 'Cairo',
  timeZone: 'Africa/Cairo',
  founder: 'Kareem Fahmy',
  socials: [] as { label: string; href: string }[],
};

export const nav = [
  { href: '/work/', label: 'Work' },
  { href: '/studio/', label: 'Studio' },
  { href: '/contact/', label: 'Contact' },
];

export const hero = {
  title: 'LemonDrop',
  intro:
    'A creative digital studio, made in Cairo.',
  meta: ['Strategy, design, engineering', 'Working worldwide'],
  cue: 'Scroll',
  // The studio's own footage (two edits joined into one seamless loop). Phones get a 1280 px encode.
  video: { src: '/hero/hero.mp4', mobile: '/hero/hero-mobile.mp4', poster: '/hero/hero-poster.jpg', width: 1652, height: 994 },
};

// First screen of the kit: the assembled mark, before the scroll takes it apart.
export const kitIntro = {
  title: 'Every project is built like our mark.',
  text: 'A block, a step and a drop. Each part is one discipline, and nothing ships until all three lock together.',
  cue: 'Scroll to take it apart',
};

// The three parts of the mark, and what each one stands for in the work.
export const chapters: {
  part: Part | 'all';
  label: string;
  title: string;
  text: string;
  dims: string;
}[] = [
  {
    part: 'block',
    label: 'The block',
    title: 'Strategy',
    text:
      'Every project starts as a pile of wants. We sort them into the few that matter: who it is for, what it must do on day one, and what can wait. You get a plan you can hold us to.',
    dims: '148 × 377',
  },
  {
    part: 'drop',
    label: 'The drop',
    title: 'Design',
    text:
      'The part people actually feel. Interface, identity on screen, motion and words, designed together so the product looks like one thing and makes sense on the first try.',
    dims: 'r 188.5',
  },
  {
    part: 'step',
    label: 'The step',
    title: 'Engineering',
    text:
      'The joint that makes the other two hold. Fast, accessible front ends, connected to the platforms, data and tools your business already runs on. We pick technology for the job, not for the trend.',
    dims: '81 × 127',
  },
  {
    part: 'all',
    label: 'Assembled',
    title: 'Shipped, then looked after.',
    text:
      'The parts lock together, go live and get measured. We stay on after launch to fix, tune and add what the next stage needs.',
    dims: '522 × 377',
  },
];

// Who we are: the introduction after the hero. The hero says the name and what we make; this says
// how we work and why that matters.
export const statement = {
  label: 'Who we are',
  title: 'A small studio for big ideas, start to finish.',
  text: 'We shape the plan, design the experience and engineer the product: websites, online stores, apps and the systems behind them, for founders and teams anywhere.',
  facts: ['One studio, three disciplines', 'Based in Cairo', 'Working worldwide'],
};

// What we make. `need` is the matching chip on the contact page: each row links there with it selected.
export const capabilities = [
  { title: 'Websites and Platforms', line: 'Marketing sites, editorial sites, member areas.', need: 'A website' },
  { title: 'Online Stores', line: 'Catalogue, checkout and the operations behind them.', need: 'An online store' },
  { title: 'Product and App Interfaces', line: 'Dashboards, tools and flows people use daily.', need: 'An app or product interface' },
  { title: 'Brand Systems for Screens', line: 'Identity that survives contact with a real interface.', need: 'A brand for screens' },
  { title: 'Design Systems', line: 'Components and rules your team can keep extending.', need: 'A design system' },
  { title: 'Care and Growth', line: 'Updates, testing and new features after launch.', need: 'Help with something live' },
];

export const projects: Project[] = [
  {
    slug: 'saeid-rabie',
    title: 'Saeid Rabie',
    client: 'Saeid Rabie Hair Salon',
    sector: 'Brand site',
    year: 2025,
    services: ['Strategy', 'Design', 'Framer build'],
    url: 'https://saeidrabie.com/',
    summary:
      "The online home of a men's salon that has been cutting hair since 1980: the brand, its services, a gallery and every branch across Egypt, in one site that works as well on a phone as on a desk.",
    palette: ['#0B0B0B', '#E8B63A', '#EFEFEF'],
    layout: 'tilt',
    context:
      'Saeid Rabie has been a name in men\'s grooming in Egypt since 1980, with 16 branches and a salon truck on the road. What it lacked was one place that showed the brand properly or told you where the nearest branch was and how to reach it.',
    idea:
      'Make the site the salon\'s front window and its directory at once. The founder and the craft lead the home page, in black and gold with the signature script; underneath, every branch has its own page with opening hours, phone, address and a map link, so finding the nearest chair takes two taps.',
    craft: [
      { kind: 'palette', caption: 'Black, gold and white, taken from the salons themselves: the gold of the lettering over every door.' },
      { kind: 'shot', src: '/work/saeid-rabie/branches.jpg', alt: 'The all-branches page: a grid of salon storefronts, each with its area and a View details button', caption: 'Sixteen branches, one index. Each card opens that branch\'s own page.' },
      { kind: 'shot', src: '/work/saeid-rabie/branch.jpg', alt: 'A branch page for Oscar, New Cairo, with a photo of the salon, opening hours, phone, address and a Google Maps button', caption: 'Every branch gets hours, a phone number that dials, the address and a map link.' },
      { kind: 'shot', src: '/work/saeid-rabie/services.jpg', alt: 'The services section: five tall image panels for haircuts, grooming, hair colouring, skin care and the groom\'s package', caption: 'The specialties, as panels you can scan in a second.' },
      { kind: 'shot', src: '/work/saeid-rabie/truck.jpg', alt: 'The Saeid Rabie Truck section: a photo of the branded van beside a description and a Book now button', caption: 'The salon on wheels, with booking a tap away.' },
      { kind: 'shot', src: '/work/saeid-rabie/phones.jpg', alt: 'Two phone screens of the site: the home page with the founder, and a branch page', caption: 'Designed for the phone first, then scaled up to the desk.' },
    ],
    outcome:
      'A complete online presence built in Framer: home, about, services, a gallery, an all-branches index and a page for every branch, tuned for phones. Live at saeidrabie.com.',
    media: {
      intro: '/work/saeid-rabie/intro.mp4', // screen recording of the live site loading: preloader into hero
      cover: '/work/saeid-rabie/cover.jpg',
      home: '/work/saeid-rabie/home.jpg', // hero photography, site UI hidden, for the full-screen reel
      focus: '70% 50%',
      coverAlt: 'The Saeid Rabie home page: the founder in black and white beside the salon\'s script logo and the words Hair Salon',
    },
  },
  {
    slug: 'larret',
    title: "L'Arrêt",
    client: "L'Arrêt Creative House",
    sector: 'Agency site',
    year: 2026,
    services: ['Design', 'Framer build'],
    url: 'https://larret.co/',
    summary:
      'The website for a cinematic creative house working across Europe and MENA: its films, its five services and its brand, carried from the identity into a site that moves like their work.',
    palette: ['#244F43', '#FF75C3', '#F2F2F2'],
    layout: 'row',
    context:
      "L'Arrêt came with an identity already made: a deep cinema green, a hot pink, a script-and-capitals logotype and a name that means \"a stop\". They needed one place for their work, their five services and their way of working, that felt like the brand rather than a template wearing its colours.",
    idea:
      "Take the name as the brief: a site that makes you stop. It opens on film, slows the scroll with large statements in the brand's own type, and lets the green and pink carry every section, from the services and the four-step process to a pink footer that closes on what the word means.",
    craft: [
      { kind: 'palette', caption: 'Cinema green, brand pink and white, taken straight from the identity and used at full strength.' },
    ],
    outcome:
      "Their whole digital presence in one Framer site: work, services, the team, the process and contact. Live at larret.co.",
    media: {
      cover: '/work/larret/cover.jpg',
      home: '/work/larret/home.jpg', // hero photography, site UI hidden, for the full-screen reel
      focus: '84% 50%',
      coverAlt: "The L'Arrêt home page: a woman in a pink dress in a green cinema, under the line We create what stays",
    },
  },
  {
    slug: 'baseload',
    title: 'Baseload',
    client: 'Energy monitoring start-up',
    sector: 'Product',
    year: 2025,
    services: ['Strategy', 'Design', 'Engineering'],
    summary:
      'A dashboard that tells small business owners which machine is wasting money, in plain words, before the bill arrives.',
    palette: ['#0C2B30', '#7FD3C6', '#EEF3F1'],
    layout: 'sunrise',
    context:
      'The sensors already collected good data. The product showed it as charts only an engineer could read, so the owners paying for it rarely opened it.',
    idea:
      'Lead with sentences, not charts. Each morning the app says what changed and what to do about it, and the chart is one tap away for anyone who wants it.',
    craft: [
      { kind: 'palette', caption: 'Calm teal for normal, the drop colour only when something needs attention.' },
      { kind: 'flow', caption: 'From alert to action in one screen.', steps: ['Morning note', 'Open the machine', 'See the cause', 'Book a fix'] },
      { kind: 'layout', caption: 'Dashboard schematic: the sentence first, the chart second.', labels: ['Chart', 'Morning note', 'Act'] },
    ],
    outcome:
      'Shipped as a responsive web app with a design system the in-house team now extends.',
    placeholder: true,
  },
  {
    slug: 'night-shift',
    title: 'Night Shift',
    client: 'Clinic network',
    sector: 'Internal tool',
    year: 2024,
    services: ['Strategy', 'Design', 'Engineering'],
    summary:
      'A scheduling tool that lets clinic staff swap shifts from their phones, so a manager no longer rebuilds the rota by hand.',
    palette: ['#111A22', '#F2AE4E', '#E7E5E0'],
    layout: 'tower',
    context:
      'Shifts lived in a shared spreadsheet. Every swap meant a chain of messages, and the manager spent evenings checking that every room still had cover.',
    idea:
      'Make the rules do the checking. Staff offer and accept swaps themselves; the tool only allows swaps that keep every room covered and every person within their hours.',
    craft: [
      { kind: 'palette', caption: 'High contrast for night use, the drop colour for open shifts.' },
      { kind: 'flow', caption: 'A swap, start to finish, on a phone.', steps: ['Offer a shift', 'A colleague accepts', 'Rules check', 'Rota updates'] },
      { kind: 'layout', caption: 'Rota schematic: rooms as rows, people as blocks.', labels: ['Rooms', 'Shifts', 'Swap'] },
    ],
    outcome:
      'Shipped as an installable web app used on the ward floor.',
    placeholder: true,
  },
];

export const studio = {
  title: 'A small studio that builds whole things.',
  lead:
    'LemonDrop exists because most good ideas die in handovers. Strategy goes to one team, design to another, code to a third, and each one loses a little of what was meant. We keep all three in the same room.',
  method: [
    {
      part: 'block' as Part,
      title: 'The block is the plan',
      text: 'Before anything is drawn we agree what the product is for, who uses it and what success looks like. Short, written down, signed off.',
    },
    {
      part: 'drop' as Part,
      title: 'The drop is the experience',
      text: 'Design is where the plan becomes something people can see and use. We test it with real content and real devices before it is final.',
    },
    {
      part: 'step' as Part,
      title: 'The step is the build',
      text: 'Engineering joins the parts. We write code that loads fast, works with a keyboard and a screen reader, and stays easy to change.',
    },
  ],
  services: [
    { title: 'Strategy', items: ['Discovery workshops', 'Audits of what you have now', 'Product and content definition', 'Technical planning'] },
    { title: 'Design', items: ['Interface and experience design', 'Visual identity for digital', 'Interactive prototypes', 'Design systems and documentation'] },
    { title: 'Engineering', items: ['Websites and web applications', 'Commerce builds and migrations', 'CMS and third-party integrations', 'Accessibility and performance work'] },
    { title: 'After launch', items: ['Care plans', 'Analytics and reporting', 'Experiments and iteration', 'Team training'] },
  ],
  founder: {
    name: 'Kareem Fahmy',
    role: 'Founder, design and engineering',
    bio:
      'Kareem studied computer science and spent years in technical support for production software, which is where he learned exactly what breaks after launch. He started LemonDrop to design and build things that hold up once real people use them.',
  },
  steps: [
    { title: 'Intro call', text: 'We hear the idea and ask the awkward questions early.' },
    { title: 'Proposal', text: 'Scope, timeline and price in writing, with what is not included.' },
    { title: 'Strategy', text: 'A short sprint that ends in a plan you approve.' },
    { title: 'Design', text: 'Real screens, tested on real devices, revised with you.' },
    { title: 'Build', text: 'Weekly releases you can click through, not a reveal at the end.' },
    { title: 'Launch and care', text: 'We go live together and stay on for what comes next.' },
  ],
};

// The footer's big button. On the contact page the visitor is already starting a project, so the
// button offers the work instead of pointing at the page they are on.
export const footerCta = {
  default: { ask: 'Have an idea that needs taking apart?', label: 'Start a project', href: '/contact/' },
  contact: { ask: 'Not ready to brief us yet?', label: 'See the work', href: '/work/' },
};

export const contact = {
  title: 'Tell us what you want to build.',
  lead: 'Pick what applies, add a sentence, and we will write the email for you. We reply within one working day, Cairo time.',
  needs: ['A website', 'An online store', 'An app or product interface', 'A brand for screens', 'A design system', 'Help with something live', 'Not sure yet'],
  timelines: ['As soon as possible', 'In the next three months', 'Later this year', 'Just exploring'],
};
