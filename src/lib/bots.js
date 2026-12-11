export const BOT_DIFFICULTIES = [
  { id: 'easy', label: 'Easy', desc: 'Makes random Junk Card swaps, risky doubles/splits, and plays loose hit/stand thresholds.' },
  { id: 'medium', label: 'Medium', desc: 'Applies standard casino Blackjack intuition without Torture-specific scoring adjustments.' },
  { id: 'hard', label: 'Hard', desc: 'Uses solved Torture splits, folds, Press math, and optimal single-card Junk upgrades.' },
  { id: 'pro', label: 'Pro', desc: 'Full mathematical optimal: exact S17/S27 DP, 2-card Junk combos, Ace denial, HFS guards, and Free-Play Dealer table reads.' },
];

export const BOT_THINK_MS = 700;

export function thinkDelay() {
  return BOT_THINK_MS;
}

export const BOT_PROFILE_COUNT = 12;

const STYLE_NAMES = {
  nit: ['Maverick', 'Camila', 'Liam', 'Nora', 'Elijah', 'Amelia', 'Grayson', 'Evelyn', 'Benjamin', 'Penelope', 'Elias', 'Lainey'],
  tag: ['Julian', 'Aria', 'Cooper', 'Nova', 'Asher', 'Aurora', 'Samuel', 'Luna', 'Levi', 'Eliana', 'James', 'Mila'],
  lag: ['Hudson', 'Scarlett', 'Theo', 'Harper', 'Alexander', 'Emma', 'Mateo', 'Ivy', 'Leo', 'Lily', 'Muhammad', 'Gianna'],
  shark: ['Oliver', 'Willow', 'Wyatt', 'Delilah', 'Lucas', 'Olivia', 'Noah', 'Violet', 'Luke', 'Stella', 'Waylon', 'Avery'],
  calling_station: ['Mason', 'Paisley', 'Santiago', 'Elena', 'Weston', 'Ella', 'Sebastian', 'Iris', 'Luca', 'Sophia', 'Carter', 'Valentina'],
  rock: ['Owen', 'Mia', 'Josiah', 'Layla', 'Daniel', 'Ayla', 'Ethan', 'Sofia', 'Isaiah', 'Zoe', 'Ezra', 'Eleanor'],
  maniac: ['Gabriel', 'Elizabeth', 'Silas', 'Isabella', 'Theodore', 'Charlotte', 'Jack', 'Amara', 'Rowan', 'Lucy', 'Michael', 'Sadie'],
  sss: ['Bennett', 'Chloe', 'Joseph', 'Ava', 'Ezekiel', 'Abigail', 'Atlas', 'Hazel', 'Henry', 'Isla', 'William', 'Riley'],
  deep_stack: ['Enzo', 'Naomi', 'Thomas', 'Zoey', 'Isaac', 'Emilia', 'Caleb', 'Claire', 'David', 'Maya', 'Jackson', 'Alice'],
  donkey: ['Kai', 'Grace', 'Nathan', 'Clara', 'Beau', 'Hannah', 'Miles', 'Madison', 'Jeremiah', 'Brooklyn', 'Logan', 'Ellie'],
};

const STYLE_KEYS = Object.keys(STYLE_NAMES);

export function resolveStyle(styleId, rng = Math.random) {
  if (styleId && styleId !== 'random' && STYLE_NAMES[styleId]) return styleId;
  return STYLE_KEYS[Math.floor(rng() * STYLE_KEYS.length)];
}

export function botProfilesForStyle(styleId) {
  const baseId = STYLE_NAMES[styleId] ? styleId : 'tag';
  const names = STYLE_NAMES[baseId] || STYLE_NAMES.tag;
  return Array.from({ length: BOT_PROFILE_COUNT }, (_, i) => ({
    id: `${baseId}-${i + 1}`,
    styleId: baseId,
    name: names[i],
  }));
}

export function assignProfiles(styleIds, rng = Math.random) {
  const used = {};
  return (styleIds || []).map((styleId) => {
    const profiles = botProfilesForStyle(resolveStyle(styleId, rng));
    const taken = used[profiles[0].styleId] || new Set();
    let candidates = profiles.filter((p) => !taken.has(p.id));
    if (!candidates.length) candidates = profiles;
    const pick = candidates[Math.floor(rng() * candidates.length)];
    taken.add(pick.id);
    used[profiles[0].styleId] = taken;
    return pick;
  });
}
