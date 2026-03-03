import { Species, ObservableTraits, HymeniumType, SmellType, FleshColorChange } from '@/src/types/species';
import { ObservationAnswer, TraitConflict } from '@/src/types/observation';
import { SpeciesMatch } from '@/src/types/observation';

// Human-readable labels for trait paths
const TRAIT_LABELS: Record<string, string> = {
  'habitat.substrate': 'Growing substrate',
  'cap.shape': 'Cap shape',
  'cap.size_range_cm': 'Cap size',
  'cap.color_hex': 'Cap color',
  'hymenium.type': 'Underside type (gills/pores/ridges)',
  'hymenium.gill_attachment': 'Gill attachment',
  'hymenium.gill_spacing': 'Gill spacing',
  'hymenium.gill_color_hex': 'Gill color',
  'stalk.present': 'Stalk presence',
  'stalk.ring': 'Ring (annulus)',
  'stalk.volva': 'Volva (basal cup)',
  'flesh.color_hex': 'Flesh color',
  'flesh.color_change': 'Color change when cut',
  'spore_print.color_hex': 'Spore print color',
  'smell': 'Smell',
  'bruising.bruises': 'Bruising',
};

// Trait weights for scoring (higher = more diagnostic)
const TRAIT_WEIGHTS: Record<string, number> = {
  'hymenium.type': 10,
  'stalk.volva': 9,
  'spore_print.color_hex': 8,
  'stalk.ring': 7,
  'habitat.substrate': 6,
  'smell': 5,
  'cap.color_hex': 4,
  'hymenium.gill_attachment': 4,
  'hymenium.gill_spacing': 3,
  'hymenium.gill_color_hex': 3,
  'stalk.present': 3,
  'flesh.color_hex': 2,
  'flesh.color_change': 2,
  'cap.shape': 2,
  'cap.size_range_cm': 1,
  'bruising.bruises': 1,
};

// Convert hex to RGB
function hexToRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '');
  return [
    parseInt(cleaned.substring(0, 2), 16),
    parseInt(cleaned.substring(2, 4), 16),
    parseInt(cleaned.substring(4, 6), 16),
  ];
}

// Convert RGB to CIELAB (simplified)
function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  // Normalize to 0-1
  let rr = r / 255;
  let gg = g / 255;
  let bb = b / 255;

  // sRGB to linear
  rr = rr > 0.04045 ? Math.pow((rr + 0.055) / 1.055, 2.4) : rr / 12.92;
  gg = gg > 0.04045 ? Math.pow((gg + 0.055) / 1.055, 2.4) : gg / 12.92;
  bb = bb > 0.04045 ? Math.pow((bb + 0.055) / 1.055, 2.4) : bb / 12.92;

  // Linear RGB to XYZ (D65)
  let x = rr * 0.4124564 + gg * 0.3575761 + bb * 0.1804375;
  let y = rr * 0.2126729 + gg * 0.7151522 + bb * 0.0721750;
  let z = rr * 0.0193339 + gg * 0.1191920 + bb * 0.9503041;

  // Normalize by D65 white point
  x /= 0.95047;
  y /= 1.0;
  z /= 1.08883;

  // XYZ to Lab
  const f = (t: number) => t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116;

  const L = 116 * f(y) - 16;
  const a = 500 * (f(x) - f(y));
  const bLab = 200 * (f(y) - f(z));

  return [L, a, bLab];
}

// Delta E (CIE76) perceptual color distance
function deltaE(hex1: string, hex2: string): number {
  const [r1, g1, b1] = hexToRgb(hex1);
  const [r2, g2, b2] = hexToRgb(hex2);
  const [L1, a1, b1Lab] = rgbToLab(r1, g1, b1);
  const [L2, a2, b2Lab] = rgbToLab(r2, g2, b2);

  return Math.sqrt(
    Math.pow(L2 - L1, 2) +
    Math.pow(a2 - a1, 2) +
    Math.pow(b2Lab - b1Lab, 2)
  );
}

// Check if observed color matches any of the species colors (within threshold)
function colorMatches(observedHex: string, speciesHexes: string[], threshold: number = 25): boolean {
  return speciesHexes.some(speciesHex => deltaE(observedHex, speciesHex) < threshold);
}

// Get a value from a nested object using dot notation
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

// Build a trait map from observation answers
function buildObservedTraits(answers: ObservationAnswer[]): Record<string, any> {
  const traits: Record<string, any> = {};
  for (const answer of answers) {
    if (!answer.skipped) {
      traits[answer.question_id] = answer.value;
    }
  }
  return traits;
}

// Map question IDs to trait paths
const QUESTION_TO_TRAIT: Record<string, string> = {
  substrate: 'habitat.substrate',
  cap_shape: 'cap.shape',
  cap_size: 'cap.size_range_cm',
  cap_color: 'cap.color_hex',
  hymenium_type: 'hymenium.type',
  gill_attachment: 'hymenium.gill_attachment',
  gill_spacing: 'hymenium.gill_spacing',
  gill_color: 'hymenium.gill_color_hex',
  stalk_present: 'stalk.present',
  ring: 'stalk.ring',
  volva: 'stalk.volva',
  flesh_color: 'flesh.color_hex',
  flesh_color_change: 'flesh.color_change',
  spore_print_color: 'spore_print.color_hex',
  smell: 'smell',
  bruising: 'bruising.bruises',
};

interface TraitComparison {
  trait_path: string;
  matched: boolean;
  weight: number;
  label: string;
  observed_value: any;
  expected_value: any;
}

function compareTrait(
  questionId: string,
  observedValue: any,
  species: Species
): TraitComparison | null {
  const traitPath = QUESTION_TO_TRAIT[questionId];
  if (!traitPath) return null;

  const speciesValue = getNestedValue(species.observable_traits, traitPath);
  if (speciesValue === undefined || speciesValue === null) return null;

  const weight = TRAIT_WEIGHTS[traitPath] || 1;
  const label = TRAIT_LABELS[traitPath] || traitPath;

  // Boolean comparison (handles string 'true'/'false' from UI)
  if (typeof speciesValue === 'boolean') {
    const observed = typeof observedValue === 'string'
      ? observedValue === 'true'
      : Boolean(observedValue);
    return {
      trait_path: traitPath,
      matched: observed === speciesValue,
      weight,
      label,
      observed_value: observed,
      expected_value: speciesValue,
    };
  }

  // String enum comparison (e.g., hymenium type, smell)
  if (typeof observedValue === 'string' && typeof speciesValue === 'string') {
    return {
      trait_path: traitPath,
      matched: observedValue === speciesValue,
      weight,
      label,
      observed_value: observedValue,
      expected_value: speciesValue,
    };
  }

  // String vs enum (e.g., flesh_color_change)
  if (typeof observedValue === 'string' && typeof speciesValue === 'string') {
    return {
      trait_path: traitPath,
      matched: observedValue === speciesValue,
      weight,
      label,
      observed_value: observedValue,
      expected_value: speciesValue,
    };
  }

  // Color comparison (observed hex vs species hex array)
  if (typeof observedValue === 'string' && Array.isArray(speciesValue) && traitPath.includes('color')) {
    return {
      trait_path: traitPath,
      matched: colorMatches(observedValue, speciesValue),
      weight,
      label,
      observed_value: observedValue,
      expected_value: speciesValue,
    };
  }

  // Array comparison (multi-select, e.g., substrate)
  if (Array.isArray(observedValue) && Array.isArray(speciesValue)) {
    const hasOverlap = observedValue.some(v => speciesValue.includes(v));
    return {
      trait_path: traitPath,
      matched: hasOverlap,
      weight,
      label,
      observed_value: observedValue,
      expected_value: speciesValue,
    };
  }

  // Single select from array (e.g., cap shape observed as string, species has array)
  if (typeof observedValue === 'string' && Array.isArray(speciesValue)) {
    return {
      trait_path: traitPath,
      matched: speciesValue.includes(observedValue),
      weight,
      label,
      observed_value: observedValue,
      expected_value: speciesValue,
    };
  }

  // Range comparison (size): check if observed value falls within species range
  if (typeof observedValue === 'number' && Array.isArray(speciesValue) && speciesValue.length === 2) {
    const [min, max] = speciesValue;
    return {
      trait_path: traitPath,
      matched: observedValue >= min && observedValue <= max,
      weight,
      label,
      observed_value: observedValue,
      expected_value: speciesValue,
    };
  }

  return null;
}

// Format a raw trait value into a human-readable string
function formatValue(value: any, traitPath: string): string {
  if (typeof value === 'boolean') {
    return value ? 'yes' : 'no';
  }
  if (typeof value === 'number') {
    return `${value} cm`;
  }
  if (Array.isArray(value)) {
    // Numeric range [min, max]
    if (value.length === 2 && typeof value[0] === 'number') {
      return `${value[0]}-${value[1]} cm`;
    }
    // Color hex array — not useful to show hex codes
    if (traitPath.includes('color')) {
      return 'observed color';
    }
    return value.map(v => String(v).replace(/_/g, ' ')).join(', ');
  }
  if (typeof value === 'string') {
    if (traitPath.includes('color') && value.startsWith('#')) {
      return 'observed color';
    }
    return value.replace(/_/g, ' ');
  }
  return String(value);
}

export function formatConflictMessage(conflict: string | TraitConflict): string {
  if (typeof conflict === 'string') return conflict;

  const { label, expected, observed } = conflict;

  // Boolean traits
  if (expected === 'yes' || expected === 'no') {
    if (expected === 'yes') {
      return `${label}: expected, not observed`;
    }
    return `${label}: not expected, but observed`;
  }

  // Color traits — hex values aren't meaningful to show
  if (label.toLowerCase().includes('color')) {
    return `${label} doesn't match`;
  }

  // Range traits (e.g. "3-12 cm")
  if (/^\d+(\.\d+)?-\d+(\.\d+)? cm$/.test(expected)) {
    return `${label} is ${expected}, observed ${observed}`;
  }

  // Enum/array default
  return `${label} is ${expected}, not ${observed}`;
}

// Critical traits that indicate danger if unobserved
const CRITICAL_SAFETY_TRAITS = ['stalk.volva', 'stalk.ring', 'hymenium.type'];

export function scoreSpecies(
  answers: ObservationAnswer[],
  species: Species
): SpeciesMatch {
  const observedTraits = buildObservedTraits(answers);
  const comparisons: TraitComparison[] = [];

  // Compare each answered question
  for (const answer of answers) {
    if (answer.skipped) continue;
    const comparison = compareTrait(answer.question_id, answer.value, species);
    if (comparison) {
      comparisons.push(comparison);
    }
  }

  // Calculate weighted score
  const totalWeight = comparisons.reduce((sum, c) => sum + c.weight, 0);
  const matchedWeight = comparisons.reduce((sum, c) => sum + (c.matched ? c.weight : 0), 0);
  const score = totalWeight > 0 ? matchedWeight / totalWeight : 0;

  const matched_traits = comparisons.filter(c => c.matched).map(c => c.label);
  const conflicting_traits: TraitConflict[] = comparisons
    .filter(c => !c.matched)
    .map(c => ({
      label: c.label,
      expected: formatValue(c.expected_value, c.trait_path),
      observed: formatValue(c.observed_value, c.trait_path),
    }));

  // Identify unobserved critical traits
  const answeredTraitPaths = new Set(
    answers
      .filter(a => !a.skipped)
      .map(a => QUESTION_TO_TRAIT[a.question_id])
      .filter(Boolean)
  );

  const unobserved_critical_traits = CRITICAL_SAFETY_TRAITS
    .filter(trait => !answeredTraitPaths.has(trait))
    .map(trait => TRAIT_LABELS[trait] || trait);

  return {
    species_id: species.id,
    score,
    matched_traits,
    conflicting_traits,
    unobserved_critical_traits,
  };
}

export function rankSpecies(
  answers: ObservationAnswer[],
  allSpecies: Species[]
): SpeciesMatch[] {
  const matches = allSpecies.map(species => scoreSpecies(answers, species));

  // Safety override: deadly species with >20% match always shown
  const safetyOverrides = matches.filter(
    m => {
      const species = allSpecies.find(s => s.id === m.species_id);
      return species?.edibility === 'deadly' && m.score >= 0.2;
    }
  );

  // Sort by score descending
  matches.sort((a, b) => b.score - a.score);

  // Ensure deadly species with safety override are included
  for (const override of safetyOverrides) {
    if (!matches.find(m => m.species_id === override.species_id)) {
      matches.push(override);
    }
  }

  return matches;
}
