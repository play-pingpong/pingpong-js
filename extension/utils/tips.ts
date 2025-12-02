export type TipCategory = 'beginner' | 'intermediate' | 'advanced' | 'feature' | 'branding';

export interface Tip {
  id: string;
  category: TipCategory;
  text: string;
  icon?: string;
}

// 🟢 BEGINNER TIPS (Basics) — 12 tips
const beginnerTips: Tip[] = [
  { id: 'b1', category: 'beginner', text: 'Press Cmd ⌘ + Enter (or Ctrl + Enter) to send a request instantly.' },
  { id: 'b2', category: 'beginner', text: 'You can resize panels by dragging the vertical dividers.' },
  { id: 'b3', category: 'beginner', text: 'Save frequent requests to a collection for quicker access.' },
  { id: 'b4', category: 'beginner', text: 'Switch between tabs to work on multiple endpoints at once.' },
  { id: 'b5', category: 'beginner', text: 'Double-click a tab to rename your request.' },
  { id: 'b6', category: 'beginner', text: 'Click the + icon next to tabs to create a new request.' },
  { id: 'b7', category: 'beginner', text: 'You can import a Postman collection via the Import button.' },
  { id: 'b8', category: 'beginner', text: 'Click on any saved request to load it instantly.' },
  { id: 'b9', category: 'beginner', text: 'You can collapse/expand sections like Params and Headers for cleaner editing.' },
  { id: 'b10', category: 'beginner', text: 'The response panel can be collapsed if you need more space to edit requests.' },
  { id: 'b11', category: 'beginner', text: 'Hover over any input to see helpful tooltips.' },
  { id: 'b12', category: 'beginner', text: 'Use history to quickly revisit previously tested APIs.' },
];

// 🔵 INTERMEDIATE TIPS (Better Workflows) — 12 tips
const intermediateTips: Tip[] = [
  { id: 'i1', category: 'intermediate', text: 'Use environments to switch between Dev / Staging / Prod URLs.' },
  { id: 'i2', category: 'intermediate', text: 'Add variables like {{token}} in headers for dynamic requests.' },
  { id: 'i3', category: 'intermediate', text: 'You can add query parameters directly using the Params section.' },
  { id: 'i4', category: 'intermediate', text: 'Set Content-Type automatically by selecting Body type.' },
  { id: 'i5', category: 'intermediate', text: 'Duplicate any request via right-click on the tab.' },
  { id: 'i6', category: 'intermediate', text: 'Drag and reorder your collection items however you like.' },
  { id: 'i7', category: 'intermediate', text: 'Use folders inside collections to organize large APIs.' },
  { id: 'i8', category: 'intermediate', text: 'Keyboard shortcut: Ctrl/Cmd + L focuses the URL bar.' },
  { id: 'i9', category: 'intermediate', text: 'Save responses from the runner view for debugging later.' },
  { id: 'i10', category: 'intermediate', text: 'Use the "Format JSON" button to beautify responses.' },
  { id: 'i11', category: 'intermediate', text: 'Switch between Formatted, Raw, and Preview views depending on your needs.' },
  { id: 'i12', category: 'intermediate', text: 'Click "Copy cURL" to quickly share reproducible API steps with teammates.' },
];

// 🟣 ADVANCED TIPS (Pro Mode) — 12 tips
const advancedTips: Tip[] = [
  { id: 'a1', category: 'advanced', text: 'Add Assertions to validate responses automatically.' },
  { id: 'a2', category: 'advanced', text: 'You can test multiple endpoints at once using the Collection Runner.' },
  { id: 'a3', category: 'advanced', text: 'Export test results as a downloadable report.' },
  { id: 'a4', category: 'advanced', text: 'Use Authorization presets (Bearer, Basic, Custom).' },
  { id: 'a5', category: 'advanced', text: 'View detailed timing information (DNS, TTFB, SSL) in the response.' },
  { id: 'a6', category: 'advanced', text: 'Chain requests together using environment variables.' },
  { id: 'a7', category: 'advanced', text: 'Use {{uuid}} (future) for auto-generated dynamic test data.' },
  { id: 'a8', category: 'advanced', text: 'Add retry settings in the Settings section.' },
  { id: 'a9', category: 'advanced', text: 'Use PingPong to mock any request via api.mockly.codes.' },
  { id: 'a10', category: 'advanced', text: 'Compare responses by opening them in separate tabs.' },
  { id: 'a11', category: 'advanced', text: 'Pin important responses for reference while testing others.' },
  { id: 'a12', category: 'advanced', text: 'Use auto-generated documentation to share with your team.' },
];

// 🟡 FEATURE DISCOVERY TIPS — 8 tips
const featureTips: Tip[] = [
  { id: 'f1', category: 'feature', text: 'Click "Export" to download the response as JSON.' },
  { id: 'f2', category: 'feature', text: 'Convert any request to Axios, Fetch, or cURL from the right utility bar.' },
  { id: 'f3', category: 'feature', text: 'Use the API Docs view for auto-generated REST documentation.' },
  { id: 'f4', category: 'feature', text: 'Quickly reset the entire runner using the Reset button.' },
  { id: 'f5', category: 'feature', text: 'Create shareable links (future) to send API docs to teammates.' },
  { id: 'f6', category: 'feature', text: 'Environments can store tokens, base URLs, secrets, and more.' },
  { id: 'f7', category: 'feature', text: 'Use the Filter tool in the response to search JSON quickly.' },
  { id: 'f8', category: 'feature', text: 'Use the "Pretty" view for JSON and XML formatting.' },
];

// 🟥 BRANDING + PERSONALITY (Fun, Light) — 6 tips
const brandingTips: Tip[] = [
  { id: 'br1', category: 'branding', text: 'PingPong is designed to stay out of your way — and inside your workflow.' },
  { id: 'br2', category: 'branding', text: 'Flow through APIs, one request at a time.' },
  { id: 'br3', category: 'branding', text: 'Built for developers who love fast feedback loops.' },
  { id: 'br4', category: 'branding', text: 'Test APIs the modern way — clean, simple, powerful.' },
  { id: 'br5', category: 'branding', text: 'Made with ❤️ for builders and tinkerers.' },
  { id: 'br6', category: 'branding', text: 'If it works in PingPong, it works anywhere 😉' },
];

export const allTips: Tip[] = [
  ...beginnerTips,
  ...intermediateTips,
  ...advancedTips,
  ...featureTips,
  ...brandingTips,
];

export interface TipSet {
  hero: Tip;
  secondary: Tip[];
}

const getCategoryIcon = (category: TipCategory): string => {
  switch (category) {
    case 'beginner': return '🟢';
    case 'intermediate': return '🔵';
    case 'advanced': return '⚙️';
    case 'feature': return '🧩';
    case 'branding': return '✨';
    default: return '💡';
  }
};

const getCategoryLabel = (category: TipCategory): string => {
  switch (category) {
    case 'beginner': return 'Beginner';
    case 'intermediate': return 'Intermediate';
    case 'advanced': return 'Advanced';
    case 'feature': return 'Feature';
    case 'branding': return 'Branding';
    default: return 'Tip';
  }
};

// Shuffle array using Fisher-Yates algorithm
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Generate a new tip set
export function generateTipSet(lastHeroId?: string): TipSet {
  // Hero tip: pick from Beginner or Intermediate (avoiding last one)
  const heroPool = [...beginnerTips, ...intermediateTips];
  const availableHeroes = lastHeroId 
    ? heroPool.filter(tip => tip.id !== lastHeroId)
    : heroPool;
  const shuffledHeroes = shuffleArray(availableHeroes);
  const hero = shuffledHeroes[0] || heroPool[0];

  // Secondary tips: one from each category in order (Advanced, Feature, Branding)
  // Pick one random tip from each category
  const advancedTip = shuffleArray([...advancedTips])[0];
  const featureTip = shuffleArray([...featureTips])[0];
  const brandingTip = shuffleArray([...brandingTips])[0];

  // Maintain order: Advanced, Feature, Branding
  const secondary = [advancedTip, featureTip, brandingTip];

  return { hero, secondary };
}

export { getCategoryIcon, getCategoryLabel };

