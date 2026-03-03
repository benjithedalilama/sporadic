/**
 * lookalike-parser.ts
 *
 * Parses Mushroom Observer look_alikes text into structured Lookalike[] arrays.
 * MO format is typically:
 *   "Scientific name – description of difference"
 *   "Scientific name (Common Name) – description"
 *
 * Extracts scientific names, common names, danger levels, and
 * distinguishing features. Links to known species via speciesIndex.
 */

// ---------- types (mirrored from @app/types/species) ----------

type DangerLevel = 'safe' | 'caution' | 'toxic' | 'deadly';

interface Lookalike {
  species_id: string;
  common_name: string;
  danger_level: DangerLevel;
  distinguishing_features: string[];
}

// ---------- constants ----------

const DEADLY_KEYWORDS = ['deadly', 'lethal', 'fatal'];
const TOXIC_KEYWORDS = ['toxic', 'poisonous', 'poison'];
const CAUTION_KEYWORDS = ['caution', 'inedible', 'not edible'];

// ---------- helpers ----------

/**
 * Generate a slug from a scientific name for use as a species_id fallback.
 * "Amanita phalloides" → "amanita_phalloides"
 * "Amanita muscaria var. guessowii" → "amanita_muscaria_var_guessowii"
 */
function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '_');
}

/**
 * Classify the danger level from description text.
 */
function classifyDanger(text: string): DangerLevel {
  const lower = text.toLowerCase();

  for (const kw of DEADLY_KEYWORDS) {
    if (lower.includes(kw)) return 'deadly';
  }
  for (const kw of TOXIC_KEYWORDS) {
    if (lower.includes(kw)) return 'toxic';
  }
  for (const kw of CAUTION_KEYWORDS) {
    if (lower.includes(kw)) return 'caution';
  }

  return 'safe';
}

/**
 * Extract a common name from parentheticals in text.
 * "(Common Name)" → "Common Name"
 */
function extractCommonName(text: string): string | null {
  const match = text.match(/\(([A-Z][^)]+)\)/);
  if (match) {
    const name = match[1].trim();
    // Filter out things that look like citations, not common names
    if (name.length < 50 && !/\d{4}/.test(name)) {
      return name;
    }
  }
  return null;
}

/**
 * Extract distinguishing features from the text after the dash.
 * Splits on sentences or semicolons and cleans up.
 */
function extractFeatures(text: string): string[] {
  if (!text || !text.trim()) return [];

  return text
    .split(/[;.]/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 5)
    .map((s) => {
      // Capitalize first letter
      return s.charAt(0).toUpperCase() + s.slice(1);
    });
}

// ---------- exported function ----------

/**
 * Parse Mushroom Observer look_alikes text into a Lookalike[] array.
 *
 * @param text - Raw look_alikes text from MO
 * @param speciesIndex - Map of scientific_name → species_id for linking
 * @returns Lookalike[] array
 */
export function parseLookalikes(
  text: string,
  speciesIndex: Map<string, string>,
): Lookalike[] {
  if (!text || !text.trim()) return [];

  const results: Lookalike[] = [];
  const seen = new Set<string>();

  // Split on newlines to get individual lookalike entries
  const lines = text
    .split(/\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  for (const line of lines) {
    // Try to extract scientific name (two-word Latin binomial, optionally with var.)
    const sciNameMatch = line.match(
      /([A-Z][a-z]+\s+[a-z]+(?:\s+var\.\s+[a-z]+)?)/,
    );

    if (!sciNameMatch) continue;

    const scientificName = sciNameMatch[1].trim();

    // Skip duplicates
    if (seen.has(scientificName.toLowerCase())) continue;
    seen.add(scientificName.toLowerCase());

    // Extract common name from parentheticals
    const commonName = extractCommonName(line) ?? '';

    // Extract description text after dash/em-dash
    const dashIndex = line.search(/\s[-\u2013\u2014]\s/);
    const descriptionText = dashIndex > -1
      ? line.slice(dashIndex).replace(/^[\s\-\u2013\u2014]+/, '').trim()
      : '';

    // Classify danger from the description
    const dangerLevel = classifyDanger(descriptionText || line);

    // Extract distinguishing features
    const features = extractFeatures(descriptionText);

    // Look up species_id from speciesIndex, fallback to slug
    const speciesId =
      speciesIndex.get(scientificName) ??
      speciesIndex.get(scientificName.toLowerCase()) ??
      slugify(scientificName);

    results.push({
      species_id: speciesId,
      common_name: commonName,
      danger_level: dangerLevel,
      distinguishing_features: features,
    });
  }

  return results;
}
