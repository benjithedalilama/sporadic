/**
 * prose-extractor.ts
 *
 * Extracts structured data from prose text (Mushroom Observer descriptions,
 * Wikipedia paragraphs). Provides functions to pull out key features,
 * safety warnings, size ranges, smell types, and other features.
 */

// ---------- constants ----------

const DIAGNOSTIC_KEYWORDS = [
  'distinctive',
  'characterized',
  'distinguished',
  'diagnostic',
  'recognized',
  'identified',
  'differs',
  'unlike',
  'unique',
  'key',
  'important',
  'notable',
];

const DANGER_KEYWORDS = [
  'toxic',
  'poisonous',
  'deadly',
  'fatal',
  'lethal',
  'dangerous',
  'caution',
  'warning',
  'never eat',
  'do not consume',
  'amatoxin',
  'muscarine',
  'gyromitrin',
  'coprine',
];

const SMELL_KEYWORD_MAP: Record<string, string> = {
  apricot: 'fruity',
  fruity: 'fruity',
  farinaceous: 'mealy',
  flour: 'mealy',
  cucumber: 'mealy',
  anise: 'anise',
  licorice: 'anise',
  fishy: 'fishy',
  foul: 'foul',
  unpleasant: 'foul',
  pleasant: 'fruity',
  mild: 'mushroomy',
  none: 'none',
  chemical: 'chemical',
};

const SMELL_CONTEXT_WORDS = ['smell', 'odor', 'aroma', 'scent', 'odour'];

const TOXIC_EDIBILITIES = ['toxic', 'deadly', 'poisonous', 'deadly poisonous', 'lethal'];

// ---------- helpers ----------

/**
 * Split text into sentences, handling common abbreviations, MO semicolons,
 * and newline-separated entries.
 */
function splitSentences(text: string): string[] {
  if (!text || !text.trim()) return [];

  return text
    .replace(/\s+/g, ' ')
    // Split on sentence-ending punctuation, semicolons (MO style), or newlines
    .split(/(?<=[.!?;])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Clean up a sentence: trim whitespace, remove leading bullets/dashes/numbers.
 */
function cleanSentence(sentence: string): string {
  return sentence
    .replace(/^[\s\-\u2022\u2013\u2014*]+/, '')
    .replace(/^\d+[.)]\s*/, '')
    .trim();
}

/**
 * Score a sentence by keyword density: count how many diagnostic keywords appear.
 */
function scoreDiagnostic(sentence: string): number {
  const lower = sentence.toLowerCase();
  let score = 0;
  for (const kw of DIAGNOSTIC_KEYWORDS) {
    if (lower.includes(kw)) score++;
  }
  return score;
}

/**
 * Check if a sentence is a pure reference (e.g. "See also: ...", "[1]", "(Smith 1989)")
 */
function isReferenceSentence(sentence: string): boolean {
  const lower = sentence.toLowerCase();
  if (/^\[?\d+\]?$/.test(sentence.trim())) return true;
  if (/^see also/i.test(sentence.trim())) return true;
  if (/^\([\w\s,]+\d{4}\)$/.test(sentence.trim())) return true;
  // Mostly citation brackets
  if ((lower.match(/\[\d+\]/g) || []).length > 2) return true;
  return false;
}

// ---------- exported functions ----------

/**
 * Extract key features from a diagnostic description.
 * Splits into sentences, scores each by diagnostic keyword density,
 * and returns the top 5 cleaned sentences.
 */
export function extractKeyFeatures(diagDesc: string): string[] {
  if (!diagDesc || !diagDesc.trim()) return [];

  const sentences = splitSentences(diagDesc);

  const scored = sentences
    .map((s) => ({ sentence: s, score: scoreDiagnostic(s) }))
    .sort((a, b) => b.score - a.score);

  // Take highest-scoring sentences; if none score > 0, take first 5
  const hasScored = scored.some((item) => item.score > 0);
  const candidates = hasScored
    ? scored.filter((item) => item.score > 0)
    : scored;

  return candidates
    .slice(0, 5)
    .map((item) => cleanSentence(item.sentence))
    .filter((s) => s.length >= 10);
}

/**
 * Extract safety warnings from text based on the species edibility.
 * Finds sentences containing danger keywords and adds template warnings
 * for toxic/deadly species if not enough were extracted.
 */
export function extractSafetyWarnings(text: string, edibility: string): string[] {
  const warnings: string[] = [];

  if (text && text.trim()) {
    const sentences = splitSentences(text);

    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();
      for (const kw of DANGER_KEYWORDS) {
        if (lower.includes(kw)) {
          const cleaned = cleanSentence(sentence);
          if (cleaned.length >= 10 && !warnings.includes(cleaned)) {
            warnings.push(cleaned);
          }
          break;
        }
      }
    }
  }

  // For toxic/deadly species, add template warnings if not enough extracted
  const edibilityLower = edibility.toLowerCase().trim();
  if (TOXIC_EDIBILITIES.includes(edibilityLower)) {
    const templates = [
      `Exercise extreme caution. This species is classified as ${edibilityLower}.`,
      'Do not consume without expert identification.',
      'If ingestion is suspected, seek immediate medical attention.',
    ];

    for (const template of templates) {
      if (warnings.length < 3 && !warnings.includes(template)) {
        warnings.push(template);
      }
    }
  }

  return warnings;
}

/**
 * Extract a cap size range in cm from text.
 * Tries multiple regex patterns for "X-Y cm" or "cap is X to Y cm".
 * Returns [min, max] tuple or null.
 */
export function extractSizeRange(text: string): [number, number] | null {
  if (!text || !text.trim()) return null;

  // Pattern 1: "X-Y cm" or "X to Y cm" (general)
  const generalPattern = /(\d+\.?\d*)\s*[-\u2013\u2014]|to\s*(\d+\.?\d*)\s*(?:cm|centimeters?)/i;

  // Pattern 2: cap-specific
  const capPattern = /cap\s+(?:is\s+)?(\d+\.?\d*)\s*[-\u2013\u2014to]+\s*(\d+\.?\d*)\s*(?:cm|centimeters?)/i;

  // Try cap-specific pattern first (more precise)
  const capMatch = text.match(capPattern);
  if (capMatch) {
    const min = parseFloat(capMatch[1]);
    const max = parseFloat(capMatch[2]);
    if (!isNaN(min) && !isNaN(max) && min > 0 && max > 0) {
      return [Math.min(min, max), Math.max(min, max)];
    }
  }

  // General range pattern: "X-Y cm", "X–Y cm", "X to Y cm"
  const rangePattern = /(\d+\.?\d*)\s*[-\u2013\u2014]\s*(\d+\.?\d*)\s*(?:cm|centimeters?)/i;
  const rangeMatch = text.match(rangePattern);
  if (rangeMatch) {
    const min = parseFloat(rangeMatch[1]);
    const max = parseFloat(rangeMatch[2]);
    if (!isNaN(min) && !isNaN(max) && min > 0 && max > 0) {
      return [Math.min(min, max), Math.max(min, max)];
    }
  }

  // "X to Y cm"
  const toPattern = /(\d+\.?\d*)\s+to\s+(\d+\.?\d*)\s*(?:cm|centimeters?)/i;
  const toMatch = text.match(toPattern);
  if (toMatch) {
    const min = parseFloat(toMatch[1]);
    const max = parseFloat(toMatch[2]);
    if (!isNaN(min) && !isNaN(max) && min > 0 && max > 0) {
      return [Math.min(min, max), Math.max(min, max)];
    }
  }

  return null;
}

/**
 * Extract a smell type from text by looking for smell-related keywords
 * near context words like "smell", "odor", "aroma", "scent".
 * Returns the matched SmellType string or null.
 */
export function extractSmell(text: string): string | null {
  if (!text || !text.trim()) return null;

  const lower = text.toLowerCase();
  const sentences = splitSentences(lower);

  // First pass: look for smell keywords in sentences that also contain context words
  for (const sentence of sentences) {
    const hasContext = SMELL_CONTEXT_WORDS.some((w) => sentence.includes(w));
    if (hasContext) {
      for (const [keyword, smellType] of Object.entries(SMELL_KEYWORD_MAP)) {
        if (sentence.includes(keyword)) {
          return smellType;
        }
      }
    }
  }

  // Second pass: look for smell keywords anywhere in the text near context words
  // "near" means within 100 characters
  for (const contextWord of SMELL_CONTEXT_WORDS) {
    const idx = lower.indexOf(contextWord);
    if (idx === -1) continue;

    const windowStart = Math.max(0, idx - 100);
    const windowEnd = Math.min(lower.length, idx + contextWord.length + 100);
    const window = lower.slice(windowStart, windowEnd);

    for (const [keyword, smellType] of Object.entries(SMELL_KEYWORD_MAP)) {
      if (window.includes(keyword)) {
        return smellType;
      }
    }
  }

  return null;
}

/**
 * Extract other general features from a description.
 * Returns up to 4 informative sentences, filtering out very short
 * ones and pure reference sentences.
 */
export function extractOtherFeatures(genDesc: string): string[] {
  if (!genDesc || !genDesc.trim()) return [];

  const sentences = splitSentences(genDesc);

  return sentences
    .map((s) => cleanSentence(s))
    .filter((s) => s.length >= 10)
    .filter((s) => !isReferenceSentence(s))
    .slice(0, 4);
}
