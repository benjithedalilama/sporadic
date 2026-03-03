/**
 * color-resolver.ts
 *
 * Resolves color name strings to hex color arrays matching the app's
 * color swatches. Uses color-map.json with case-insensitive fuzzy matching:
 *   1. Direct match
 *   2. Substring match (e.g. "dark brownish" → try "dark brown", "brown")
 *   3. Individual word fallback
 *
 * Hex values are within deltaE < 25 of the app's questions.ts swatches.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------- load color-map.json ----------

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COLOR_MAP_PATH = path.resolve(__dirname, '..', '..', 'color-map.json');

let colorMap: Record<string, string[]>;

try {
  colorMap = JSON.parse(fs.readFileSync(COLOR_MAP_PATH, 'utf-8')) as Record<string, string[]>;
  // Remove non-data keys
  delete (colorMap as Record<string, unknown>)['_comment'];
} catch (err) {
  console.warn(`[color-resolver] Failed to load color-map.json from ${COLOR_MAP_PATH}:`, err);
  colorMap = {};
}

// Build a lower-cased lookup for direct matching
const colorLookup = new Map<string, string[]>();
for (const [name, hexArr] of Object.entries(colorMap)) {
  colorLookup.set(name.toLowerCase().trim(), hexArr);
}

// Pre-sort keys by length descending for substring matching (longest first)
const sortedKeys = [...colorLookup.keys()].sort((a, b) => b.length - a.length);

// ---------- helpers ----------

/**
 * Strip common suffixes that don't change the base color:
 * "brownish" → "brown", "whitish" → "white", "reddish" → "red", etc.
 */
function normalizeColorName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/ish\b/g, '')    // "brownish" → "brown"
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Try to resolve a single color name to hex values.
 * Returns the hex array or null if no match found.
 */
function resolveOne(name: string): string[] | null {
  const normalized = normalizeColorName(name);

  // 1. Direct match
  const direct = colorLookup.get(normalized);
  if (direct) return direct;

  // 2. Substring match: try matching against known color names (longest first)
  for (const key of sortedKeys) {
    if (normalized.includes(key)) {
      return colorLookup.get(key)!;
    }
  }

  // 3. Try each word individually (e.g. "dark brownish olive" → try "dark", "brown", "olive")
  const words = normalized.split(/\s+/);
  for (const word of words) {
    const wordMatch = colorLookup.get(word);
    if (wordMatch) return wordMatch;
  }

  // 4. Try substring match on individual words
  for (const word of words) {
    for (const key of sortedKeys) {
      if (word.includes(key) || key.includes(word)) {
        return colorLookup.get(key)!;
      }
    }
  }

  return null;
}

// ---------- exported functions ----------

/**
 * Resolve a single color name string to an array of hex values.
 * Returns empty array if nothing matches.
 */
export function resolveColor(colorName: string): string[] {
  if (!colorName || !colorName.trim()) return [];

  const result = resolveOne(colorName);
  if (result) return [...result];

  console.warn(`[color-resolver] No match for color: "${colorName}"`);
  return [];
}

/**
 * Resolve multiple color names, merge and deduplicate hex values.
 * Returns combined unique hex array.
 */
export function resolveColors(colorNames: string[]): string[] {
  if (!colorNames || colorNames.length === 0) return [];

  const seen = new Set<string>();
  const merged: string[] = [];

  for (const name of colorNames) {
    const hexes = resolveColor(name);
    for (const hex of hexes) {
      const upper = hex.toUpperCase();
      if (!seen.has(upper)) {
        seen.add(upper);
        merged.push(hex);
      }
    }
  }

  return merged;
}
