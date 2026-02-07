import occupationsRaw from "./occupations.json";

// Mock AI capabilities grouped by category
export const capabilities = [
  // Cognitive
  { id: "cog_1", name: "Analyze Structured Data", category: "Cognitive", description: "Interpret tables, spreadsheets, and databases to extract patterns and insights" },
  { id: "cog_2", name: "Natural Language Understanding", category: "Cognitive", description: "Comprehend and generate written text, summarize documents, answer questions" },
  { id: "cog_3", name: "Logical Reasoning & Planning", category: "Cognitive", description: "Decompose complex problems, create plans, apply rules and procedures" },
  { id: "cog_4", name: "Mathematical Computation", category: "Cognitive", description: "Perform calculations, statistical analysis, and quantitative modeling" },

  // Physical
  { id: "phy_1", name: "Fine Motor Manipulation", category: "Physical", description: "Precise hand/finger movements — assembly, surgery, instrument playing" },
  { id: "phy_2", name: "Gross Motor & Navigation", category: "Physical", description: "Walk, carry, lift, and navigate physical environments" },
  { id: "phy_3", name: "Vehicle & Equipment Operation", category: "Physical", description: "Drive vehicles, operate heavy machinery, use power tools" },

  // Perceptual
  { id: "per_1", name: "Visual Recognition & Inspection", category: "Perceptual", description: "Identify objects, detect defects, read visual scenes" },
  { id: "per_2", name: "Auditory Processing", category: "Perceptual", description: "Recognize speech, detect sounds, monitor audio signals" },

  // Social
  { id: "soc_1", name: "Interpersonal Communication", category: "Social", description: "Explain, persuade, negotiate, and build rapport face-to-face" },
  { id: "soc_2", name: "Emotional Support & Counseling", category: "Social", description: "Provide empathy, manage emotional situations, counsel individuals" },
  { id: "soc_3", name: "Leadership & Coordination", category: "Social", description: "Motivate teams, delegate tasks, resolve conflicts" },

  // Creative
  { id: "cre_1", name: "Creative Content Generation", category: "Creative", description: "Write stories, compose music, create visual art and designs" },
  { id: "cre_2", name: "Design & Innovation", category: "Creative", description: "Conceive novel solutions, design products, architect systems" },
];

// Scenario presets: slider values for each capability
export const scenarioPresets = {
  "Today (~2025)": {
    cog_1: 75, cog_2: 70, cog_3: 55, cog_4: 85,
    phy_1: 10, phy_2: 15, phy_3: 25,
    per_1: 65, per_2: 60,
    soc_1: 30, soc_2: 15, soc_3: 10,
    cre_1: 55, cre_2: 35,
  },
  "Near-term (2028)": {
    cog_1: 90, cog_2: 85, cog_3: 75, cog_4: 92,
    phy_1: 20, phy_2: 25, phy_3: 40,
    per_1: 80, per_2: 75,
    soc_1: 50, soc_2: 30, soc_3: 25,
    cre_1: 75, cre_2: 55,
  },
  "Medium-term (2032)": {
    cog_1: 95, cog_2: 92, cog_3: 88, cog_4: 97,
    phy_1: 40, phy_2: 45, phy_3: 60,
    per_1: 92, per_2: 88,
    soc_1: 70, soc_2: 50, soc_3: 45,
    cre_1: 88, cre_2: 72,
  },
  "Long-term (2040)": {
    cog_1: 98, cog_2: 97, cog_3: 95, cog_4: 99,
    phy_1: 70, phy_2: 75, phy_3: 85,
    per_1: 97, per_2: 95,
    soc_1: 85, soc_2: 70, soc_3: 65,
    cre_1: 95, cre_2: 88,
  },
};

// Weight mode definitions
export const WEIGHT_MODES = {
  importance: {
    id: "importance",
    label: "Importance-Weighted",
    description: "Uses O*NET task importance and relevance ratings as a proxy for time spent. Tasks rated as more important to the occupation receive higher weight. This is systematic but may overweight infrequent-but-critical tasks.",
  },
  time: {
    id: "time",
    label: "Time-Estimated",
    description: "Uses AI-generated estimates of how a typical workday is actually divided across capabilities. May better reflect time allocation than importance ratings, but estimates are approximations, not empirical measurements.",
  },
};

// Category ordering for the slider panel
export const categoryOrder = ["Cognitive", "Physical", "Perceptual", "Social", "Creative"];

// Sector archetype profiles — importance-weighted
const sectorArchetypes = {
  "Management":               { cog_1: 0.12, cog_2: 0.15, cog_3: 0.18, cog_4: 0.05, soc_1: 0.18, soc_3: 0.22, cre_2: 0.10 },
  "Business & Finance":       { cog_1: 0.25, cog_2: 0.15, cog_3: 0.15, cog_4: 0.20, soc_1: 0.15, soc_3: 0.05, cre_2: 0.05 },
  "Technology":               { cog_1: 0.18, cog_2: 0.10, cog_3: 0.28, cog_4: 0.15, per_1: 0.05, soc_1: 0.07, cre_2: 0.17 },
  "Engineering & Architecture": { cog_1: 0.10, cog_3: 0.22, cog_4: 0.20, per_1: 0.12, soc_1: 0.08, cre_2: 0.23, soc_3: 0.05 },
  "Science":                  { cog_1: 0.22, cog_2: 0.08, cog_3: 0.18, cog_4: 0.22, per_1: 0.10, phy_1: 0.10, cre_2: 0.10 },
  "Community & Social Services": { soc_1: 0.25, soc_2: 0.25, cog_2: 0.15, cog_3: 0.15, soc_3: 0.10, cre_2: 0.05, per_2: 0.05 },
  "Legal":                    { cog_1: 0.10, cog_2: 0.30, cog_3: 0.22, soc_1: 0.20, soc_3: 0.08, cre_1: 0.10 },
  "Education":                { cog_2: 0.15, cog_3: 0.10, soc_1: 0.22, soc_2: 0.13, soc_3: 0.15, cre_1: 0.12, cre_2: 0.08, per_2: 0.05 },
  "Arts & Media":             { cre_1: 0.30, cre_2: 0.20, per_1: 0.15, cog_2: 0.12, soc_1: 0.10, cog_3: 0.08, per_2: 0.05 },
  "Healthcare Practitioners": { cog_3: 0.15, cog_1: 0.10, phy_1: 0.13, per_1: 0.12, soc_1: 0.15, soc_2: 0.18, cog_2: 0.07, soc_3: 0.10 },
  "Healthcare Support":       { phy_1: 0.15, phy_2: 0.18, soc_1: 0.18, soc_2: 0.22, per_1: 0.10, cog_3: 0.07, cog_2: 0.05, cog_1: 0.05 },
  "Protective Services":      { phy_2: 0.18, per_1: 0.15, per_2: 0.08, soc_1: 0.18, soc_2: 0.07, cog_3: 0.15, soc_3: 0.12, phy_3: 0.07 },
  "Food Service":             { phy_1: 0.22, phy_2: 0.18, per_1: 0.12, soc_1: 0.18, cog_3: 0.08, cre_2: 0.10, soc_3: 0.07, per_2: 0.05 },
  "Building & Grounds":       { phy_2: 0.35, phy_1: 0.15, phy_3: 0.15, per_1: 0.15, cog_3: 0.10, soc_1: 0.05, per_2: 0.05 },
  "Personal Care":            { soc_1: 0.22, soc_2: 0.22, phy_1: 0.15, per_1: 0.10, cog_3: 0.05, cre_1: 0.10, phy_2: 0.08, per_2: 0.08 },
  "Sales":                    { soc_1: 0.30, cog_1: 0.12, cog_2: 0.12, soc_2: 0.08, per_1: 0.08, cog_3: 0.08, cog_4: 0.07, soc_3: 0.08, phy_2: 0.07 },
  "Office & Admin":           { cog_1: 0.20, cog_2: 0.18, cog_3: 0.12, cog_4: 0.10, soc_1: 0.15, per_1: 0.05, phy_1: 0.10, phy_2: 0.05, per_2: 0.05 },
  "Farming & Fishing":        { phy_2: 0.28, phy_3: 0.18, phy_1: 0.12, per_1: 0.15, cog_3: 0.12, per_2: 0.05, soc_1: 0.05, soc_3: 0.05 },
  "Construction":             { phy_1: 0.22, phy_2: 0.22, phy_3: 0.13, per_1: 0.15, cog_3: 0.15, cog_4: 0.05, soc_1: 0.05, soc_3: 0.03 },
  "Maintenance & Repair":     { phy_1: 0.22, per_1: 0.18, cog_3: 0.20, phy_2: 0.10, phy_3: 0.10, cog_1: 0.08, soc_1: 0.07, cog_4: 0.05 },
  "Production":               { phy_1: 0.25, phy_2: 0.15, phy_3: 0.15, per_1: 0.18, cog_3: 0.10, cog_1: 0.08, cog_4: 0.05, per_2: 0.04 },
  "Transportation":           { phy_3: 0.30, per_1: 0.18, phy_2: 0.15, cog_3: 0.12, per_2: 0.08, soc_1: 0.07, phy_1: 0.05, cog_1: 0.05 },
};

// Time-estimated archetypes shift weight toward routine/time-heavy activities
// and away from important-but-infrequent ones (e.g., leadership gets lower,
// physical/routine gets higher, communication stays high since it's both
// important AND time-consuming)
const timeArchetypes = {
  "Management":               { cog_1: 0.08, cog_2: 0.18, cog_3: 0.12, cog_4: 0.03, soc_1: 0.28, soc_3: 0.18, cre_2: 0.05, per_1: 0.03, per_2: 0.05 },
  "Business & Finance":       { cog_1: 0.30, cog_2: 0.12, cog_3: 0.10, cog_4: 0.25, soc_1: 0.13, soc_3: 0.03, cre_2: 0.02, per_1: 0.05 },
  "Technology":               { cog_1: 0.12, cog_2: 0.08, cog_3: 0.35, cog_4: 0.10, per_1: 0.08, soc_1: 0.10, cre_2: 0.15, per_2: 0.02 },
  "Engineering & Architecture": { cog_1: 0.08, cog_3: 0.28, cog_4: 0.18, per_1: 0.15, soc_1: 0.10, cre_2: 0.16, soc_3: 0.03, cog_2: 0.02 },
  "Science":                  { cog_1: 0.28, cog_2: 0.05, cog_3: 0.15, cog_4: 0.18, per_1: 0.15, phy_1: 0.12, cre_2: 0.07 },
  "Community & Social Services": { soc_1: 0.32, soc_2: 0.22, cog_2: 0.18, cog_3: 0.10, soc_3: 0.05, cre_2: 0.03, per_2: 0.05, phy_2: 0.05 },
  "Legal":                    { cog_1: 0.08, cog_2: 0.38, cog_3: 0.18, soc_1: 0.22, soc_3: 0.04, cre_1: 0.08, per_1: 0.02 },
  "Education":                { cog_2: 0.12, cog_3: 0.08, soc_1: 0.30, soc_2: 0.10, soc_3: 0.12, cre_1: 0.15, cre_2: 0.05, per_2: 0.08 },
  "Arts & Media":             { cre_1: 0.35, cre_2: 0.18, per_1: 0.18, cog_2: 0.10, soc_1: 0.08, cog_3: 0.05, per_2: 0.06 },
  "Healthcare Practitioners": { cog_3: 0.10, cog_1: 0.08, phy_1: 0.18, per_1: 0.15, soc_1: 0.20, soc_2: 0.15, cog_2: 0.08, soc_3: 0.06 },
  "Healthcare Support":       { phy_1: 0.18, phy_2: 0.25, soc_1: 0.20, soc_2: 0.15, per_1: 0.12, cog_3: 0.04, cog_2: 0.03, cog_1: 0.03 },
  "Protective Services":      { phy_2: 0.25, per_1: 0.18, per_2: 0.10, soc_1: 0.20, soc_2: 0.05, cog_3: 0.10, soc_3: 0.05, phy_3: 0.07 },
  "Food Service":             { phy_1: 0.28, phy_2: 0.25, per_1: 0.10, soc_1: 0.15, cog_3: 0.05, cre_2: 0.05, soc_3: 0.04, per_2: 0.08 },
  "Building & Grounds":       { phy_2: 0.42, phy_1: 0.18, phy_3: 0.18, per_1: 0.10, cog_3: 0.05, soc_1: 0.03, per_2: 0.04 },
  "Personal Care":            { soc_1: 0.25, soc_2: 0.18, phy_1: 0.22, per_1: 0.12, cog_3: 0.03, cre_1: 0.06, phy_2: 0.10, per_2: 0.04 },
  "Sales":                    { soc_1: 0.35, cog_1: 0.08, cog_2: 0.10, soc_2: 0.08, per_1: 0.05, cog_3: 0.05, cog_4: 0.04, soc_3: 0.05, phy_2: 0.12, per_2: 0.08 },
  "Office & Admin":           { cog_1: 0.25, cog_2: 0.22, cog_3: 0.08, cog_4: 0.12, soc_1: 0.12, per_1: 0.05, phy_1: 0.08, phy_2: 0.03, per_2: 0.05 },
  "Farming & Fishing":        { phy_2: 0.35, phy_3: 0.22, phy_1: 0.15, per_1: 0.12, cog_3: 0.06, per_2: 0.04, soc_1: 0.03, soc_3: 0.03 },
  "Construction":             { phy_1: 0.28, phy_2: 0.28, phy_3: 0.15, per_1: 0.12, cog_3: 0.08, cog_4: 0.03, soc_1: 0.04, soc_3: 0.02 },
  "Maintenance & Repair":     { phy_1: 0.28, per_1: 0.20, cog_3: 0.15, phy_2: 0.15, phy_3: 0.10, cog_1: 0.05, soc_1: 0.05, cog_4: 0.02 },
  "Production":               { phy_1: 0.30, phy_2: 0.20, phy_3: 0.18, per_1: 0.15, cog_3: 0.06, cog_1: 0.05, cog_4: 0.03, per_2: 0.03 },
  "Transportation":           { phy_3: 0.38, per_1: 0.15, phy_2: 0.20, cog_3: 0.08, per_2: 0.06, soc_1: 0.05, phy_1: 0.05, cog_1: 0.03 },
};

// Simple seeded PRNG for deterministic profiles
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function hashString(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return h;
}

function normalizeProfile(profile) {
  const entries = Object.entries(profile);
  const sum = entries.reduce((a, [, v]) => a + v, 0);
  if (sum === 0) return profile;
  const normalized = {};
  for (const [k, v] of entries) {
    normalized[k] = Math.round((v / sum) * 100) / 100;
  }
  // Fix rounding
  const total = Object.values(normalized).reduce((a, b) => a + b, 0);
  if (total !== 1.0 && entries.length > 0) {
    const diff = Math.round((1.0 - total) * 100) / 100;
    normalized[entries[0][0]] = Math.round((normalized[entries[0][0]] + diff) * 100) / 100;
  }
  return normalized;
}

function generateProfile(archetype, occId, seedSuffix = "") {
  const rng = mulberry32(hashString(occId + seedSuffix));

  const profile = {};
  let sum = 0;
  for (const [capId, baseWeight] of Object.entries(archetype)) {
    const jitter = 1 + (rng() - 0.5) * 0.8;
    const w = baseWeight * jitter;
    profile[capId] = w;
    sum += w;
  }

  // Occasionally add a small random capability not in the archetype
  const allCapIds = capabilities.map((c) => c.id);
  const missing = allCapIds.filter((id) => !(id in profile));
  if (missing.length > 0 && rng() < 0.3) {
    const extra = missing[Math.floor(rng() * missing.length)];
    const w = 0.03 + rng() * 0.07;
    profile[extra] = w;
  }

  return normalizeProfile(profile);
}

// Build occupations with both weight sets
export const occupations = occupationsRaw.map((occ) => {
  const impArchetype = sectorArchetypes[occ.sector] || sectorArchetypes["Office & Admin"];
  const timeArchetype = timeArchetypes[occ.sector] || timeArchetypes["Office & Admin"];
  return {
    ...occ,
    capabilityWeights: {
      importance: generateProfile(impArchetype, occ.id, "_imp"),
      time: generateProfile(timeArchetype, occ.id, "_time"),
    },
  };
});

// Helper: get active weights for an occupation given the current mode
export function getWeights(occ, mode) {
  return occ.capabilityWeights[mode] || occ.capabilityWeights.importance;
}

// Utility: compute automation % for a single occupation given slider values
export function computeAutomation(capabilityWeights, sliderValues) {
  let automatedShare = 0;
  for (const [capId, weight] of Object.entries(capabilityWeights)) {
    const sliderPct = (sliderValues[capId] ?? 0) / 100;
    automatedShare += weight * sliderPct;
  }
  return Math.min(automatedShare, 1.0);
}

// Constants
export const HOURS_PER_YEAR = 2080; // 40 hrs/week × 52 weeks
