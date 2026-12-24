/**
 * Landing page content. Everything here is illustrative marketing copy and sample data —
 * none of it is read from, or written to, a user account or the BrewQuest API.
 */

export interface LandingImage {
  /** Image path or URL. `null` renders a clearly labelled placeholder until the asset exists. */
  src: string | null;
  alt: string;
  /** Art direction for the photograph that should eventually fill this slot. */
  brief: string;
  /** Focal point as fractions (0–1) of the image width/height, used to steer the crop. */
  focus?: { x: number; y: number };
  /** Zoom factor (>1) to crop into the focal point, e.g. one cup from a group shot. */
  zoom?: number;
}

/** Interim photography supplied for the landing page (`apps/web/public/landing`). */
const tastingStillLife = '/landing/discovery-tasting-still-life.jpg';

/**
 * Photography manifest. Replacing an image is a one-line change here
 * (local files live in `apps/web/public/landing`).
 */
export const landingImages = {
  hero: {
    src: '/landing/hero-steaming-coffee.jpg',
    alt: 'A steaming black coffee in a speckled ceramic cup on a wooden coaster, with roasted beans scattered across a dark table',
    brief:
      'Cinematic still life: ceramic cup on linen, scattered roasted beans, soft window light, steam.',
    focus: { x: 0.04, y: 0.5 },
  },
  philosophy: {
    src: '/landing/philosophy-pour-over.jpg',
    alt: 'Freshly brewed coffee being poured from a glass carafe into a speckled ceramic cup',
    brief: 'Close, warm editorial shot of a slow pour-over in natural light.',
    focus: { x: 1, y: 0.5 },
  },
  guji: {
    src: tastingStillLife,
    alt: 'A rustic stoneware mug of black filter coffee',
    brief: 'Product composition: light-roast beans, kraft bag, linen, morning light.',
    focus: { x: 0.52, y: 0.27 },
    zoom: 2,
  },
  huila: {
    src: tastingStillLife,
    alt: 'An espresso with golden crema in a speckled cup and saucer',
    brief: 'Product composition: medium-roast beans in a stoneware dish, warm shadows.',
    focus: { x: 0.57, y: 0.66 },
    zoom: 2,
  },
  kenya: {
    src: tastingStillLife,
    alt: 'Iced coffee in a ribbed glass beside a glass coffee carafe',
    brief: 'Product composition: beans beside a glass carafe, bright and clean.',
    focus: { x: 0.8, y: 0.42 },
    zoom: 2,
  },
  instant: {
    src: tastingStillLife,
    alt: 'A milky coffee with latte art in a speckled ceramic cup',
    brief: 'Everyday composition: instant coffee jar, spoon and mug on a kitchen counter.',
    focus: { x: 0.24, y: 0.46 },
    zoom: 2,
  },
  beanii: {
    src: '/beanii/beanii_template.png',
    alt: 'Beanii, a macchiato-glass mascot, waving and winking beside a speech bubble that reads “Hey there! Let’s find your perfect brew.”',
    brief: 'Beanii mascot artwork, cropped from the character sheet.',
    // The main waving pose and speech bubble from the character sheet.
    focus: { x: 0.594, y: 0.34 },
    zoom: 1.9,
  },
  passport: {
    src: '/landing/passport-travel-journal.jpg',
    alt: 'An open travel journal with a hand-drawn coffee-origin map, postage stamps and a cup of coffee',
    brief: 'Flat lay of a travel journal with coffee-origin stamps and a map.',
  },
} satisfies Record<string, LandingImage>;

export const heroContent = {
  overline: 'BrewQuest specimen 01 — The initiation',
  benefits: [
    { label: 'Discover coffee', detail: 'Explore origins, roasts and flavours at your own pace.' },
    { label: 'Understand your taste', detail: 'See what you enjoy, and why you enjoy it.' },
    { label: 'Remember every brew', detail: 'Keep the recipes and notes worth repeating.' },
  ],
  originMarker: 'Specimen · Sidama, Ethiopia',
  specimenLog: {
    label: 'Sample specimen log',
    title: 'Morning pour-over · 93 °C',
    detail: 'Natural process · Sidama, Ethiopia',
  },
  beaniiNote: 'Take your time. Great coffee responds to calm hands.',
};

export const philosophyContent = {
  paragraphs: [
    'Coffee can feel like a language you were never taught. Origins, roast levels, processing methods, brew ratios and tasting notes — it is easy to stand in front of a shelf and simply pick the familiar bag again.',
    'BrewQuest turns that noise into a gentle path. It explains the essentials in plain words, helps you notice what you actually enjoy, and remembers it for you — whether you are making your first pour-over or refining your hundredth.',
  ],
  complexities: [
    { term: 'Origins', note: 'Where a coffee grows shapes how it tastes.' },
    { term: 'Roasts', note: 'Light, medium, dark — and everything between.' },
    { term: 'Flavour profiles', note: 'From jasmine and berries to cocoa and caramel.' },
    { term: 'Brewing methods', note: 'Pour-over, French press, espresso, instant.' },
    { term: 'Terminology', note: 'Natural, washed, extraction, body — explained simply.' },
  ],
};

export const coffeeDnaContent = {
  points: [
    {
      title: 'Understand your preferences',
      body: 'Notice which flavours, roasts and brews you return to — and which you do not.',
    },
    {
      title: 'Build your taste profile',
      body: 'Your Coffee DNA grows from the coffees you try and the notes you keep.',
    },
    {
      title: 'Discover coffees that fit',
      body: 'Find coffees that align with where your palate is today, and where it is heading.',
    },
    {
      title: 'Learn your own palate',
      body: 'Over time, your coffee experiences become a clearer picture of you.',
    },
  ],
  /** Illustrative example values (0–1). Not generated from any user data. */
  exampleProfile: {
    name: 'Example profile',
    attributes: [
      { label: 'Acidity', value: 0.78 },
      { label: 'Sweetness', value: 0.66 },
      { label: 'Body', value: 0.42 },
      { label: 'Clarity', value: 0.84 },
      { label: 'Finish', value: 0.58 },
    ],
    leaningToward: ['Fruity', 'Floral', 'Bright'],
    favouriteRoast: 'Light',
    favouriteMethod: 'Pour-over',
  },
};

export interface SampleCoffee {
  name: string;
  origin: string;
  roast: string;
  notes: string[];
  brewMethod: string;
  image: LandingImage;
}

export const sampleCoffees: SampleCoffee[] = [
  {
    name: 'Hambela Natural',
    origin: 'Guji, Ethiopia',
    roast: 'Light',
    notes: ['Blueberry', 'Jasmine', 'Cacao nib'],
    brewMethod: 'Pour-over',
    image: landingImages.guji,
  },
  {
    name: 'Huila Washed',
    origin: 'Huila, Colombia',
    roast: 'Medium',
    notes: ['Red apple', 'Panela', 'Milk chocolate'],
    brewMethod: 'AeroPress',
    image: landingImages.huila,
  },
  {
    name: 'Nyeri AA',
    origin: 'Nyeri, Kenya',
    roast: 'Light–medium',
    notes: ['Blackcurrant', 'Grapefruit', 'Honey'],
    brewMethod: 'Chemex',
    image: landingImages.kenya,
  },
  {
    name: 'Everyday Instant',
    origin: 'Colombia',
    roast: 'Medium',
    notes: ['Caramel', 'Toasted nut'],
    brewMethod: 'Hot water, one spoon',
    image: landingImages.instant,
  },
];

export const journalContent = {
  features: [
    'Save the recipes you want to repeat',
    'Record tasting notes in your own words',
    'Rate each brewing experience',
    'Remember dose, grind, water and time',
    'Look back on your coffee story over time',
  ],
  sampleEntry: {
    label: 'Sample journal entry',
    coffee: 'Hambela Natural',
    origin: 'Guji, Ethiopia',
    when: 'Saturday morning',
    method: 'Pour-over',
    rating: 4,
    parameters: [
      { label: 'Dose', value: '15 g' },
      { label: 'Water', value: '250 g · 93 °C' },
      { label: 'Ratio', value: '1:16.7' },
      { label: 'Grind', value: 'Medium-fine' },
      { label: 'Brew time', value: '3:10' },
    ],
    tasting: ['Blueberry', 'Jasmine', 'Juicy'],
    note: 'Bright and sweet, like berries at breakfast. Try a slightly coarser grind next time to soften the finish.',
  },
};

export const beaniiContent = {
  intro:
    'Beanii is the small companion who keeps you company along the way — not a chatbot, but a warm presence that makes discovering coffee feel a little more personal.',
  moments: [
    { kind: 'Greeting', message: 'Good morning. Fancy something bright today?' },
    { kind: 'Coffee tip', message: 'A coarser grind can soften a bitter finish.' },
    {
      kind: 'Recommendation',
      message: 'You enjoyed jasmine notes last week — a washed Ethiopian might delight you.',
    },
    { kind: 'Celebration', message: 'Your first natural-process coffee. A new chapter!' },
    { kind: 'Mood', message: 'Slow Sunday? Here is a coffee for unhurried mornings.' },
  ],
};

export interface CoffeePersona {
  numeral: string;
  name: string;
  tagline: string;
  description: string;
  signatureCup: string;
  tone: 'cream' | 'espresso' | 'blush' | 'linen';
}

export const coffeePersonas: CoffeePersona[] = [
  {
    numeral: 'I',
    name: 'Beginner',
    tagline: 'Starting the journey',
    description:
      'New to coffee beyond the basics. BrewQuest explains what matters in plain words, one cup at a time.',
    signatureCup: 'A smooth medium roast, brewed simply',
    tone: 'cream',
  },
  {
    numeral: 'II',
    name: 'Instant Coffee Lover',
    tagline: 'Familiar and convenient',
    description:
      'You love a quick, comforting cup. Find better instant coffees and gentle next steps — no equipment required.',
    signatureCup: 'A rich instant with caramel notes',
    tone: 'blush',
  },
  {
    numeral: 'III',
    name: 'Explorer',
    tagline: 'Curious about everything',
    description:
      'You want new origins, new flavours and new methods. Keep track of what you discover and where it leads.',
    signatureCup: 'A fruit-forward natural from somewhere new',
    tone: 'linen',
  },
  {
    numeral: 'IV',
    name: 'Enthusiast',
    tagline: 'Devoted to the craft',
    description:
      'Ratios, grind sizes and extraction are part of the joy. Log every parameter and refine your technique.',
    signatureCup: 'A precisely dialled single-origin pour-over',
    tone: 'espresso',
  },
];

export const passportContent = {
  status: 'Now in BrewQuest',
  description:
    'A beautiful, personal record of every coffee that became part of your story. Log a brew to collect its verified coffee card, gather a stamp from each roaster you meet, and earn ten milestone badges along the way.',
  /** Illustrative entries for the landing page only. */
  stamps: [
    { origin: 'Ethiopia', region: 'Guji', label: 'First natural' },
    { origin: 'Colombia', region: 'Huila', label: 'Daily favourite' },
    { origin: 'Kenya', region: 'Nyeri', label: 'Brightest cup' },
    { origin: 'Guatemala', region: 'Huehuetenango', label: 'Chocolate notes' },
    { origin: 'Indonesia', region: 'Sumatra', label: 'Deep and earthy' },
    { origin: 'Brazil', region: 'Cerrado', label: 'Weekend comfort' },
  ],
};
