/**
 * merge.ts
 *
 * Merges species data from all sources (Wikidata, Mushroom Observer, Wikipedia)
 * with a clear priority chain: manual_overrides > Wikidata > MO > Wikipedia.
 *
 * Uses transform functions (enum-mapper, color-resolver, prose-extractor,
 * lookalike-parser) to convert raw values into the app's Species schema.
 *
 * SAFETY: Never auto-sets edibility to 'choice' or 'edible' - defaults to
 * 'caution' when uncertain.
 */

import type { WikidataResult } from '../sources/wikidata.js';
import type { MOResult } from '../sources/mushroom-observer.js';
import type { WikipediaResult } from '../sources/wikipedia.js';

import {
  mapCapShape,
  mapHymeniumType,
  mapGillAttachment,
  mapGillSpacing,
  mapSubstrate,
  mapSmell,
  mapEdibility,
  mapFleshColorChange,
} from './enum-mapper.js';

import { resolveColor, resolveColors } from './color-resolver.js';
import {
  extractKeyFeatures,
  extractSafetyWarnings,
  extractSizeRange,
  extractSmell,
  extractOtherFeatures,
} from './prose-extractor.js';
import { parseLookalikes } from './lookalike-parser.js';

import type {
  Species,
  Edibility,
  HymeniumType,
  GillAttachment,
  GillSpacing,
  CapShape,
  Substrate,
  SmellType,
  FleshColorChange,
  Lookalike,
} from './species-types.js';

// ---------------------------------------------------------------------------
// Text cleaning
// ---------------------------------------------------------------------------

/**
 * Strip MO wiki markup, HTML tags, and references from text.
 * Produces clean prose suitable for extraction.
 */
function cleanMOText(text: string | null | undefined): string {
  if (!text) return '';
  return text
    // MO bold/italic markup: __text__ or _text_
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    // Markdown bold/italic: **text** or *text*
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    // HTML tags
    .replace(/<[^>]+>/g, '')
    // MO/textile link markup: "label":url
    .replace(/"([^"]+)":(https?:\/\/[^\s]+)/g, '$1')
    // Raw URLs
    .replace(/https?:\/\/[^\s)]+/g, '')
    // Reference numbers: [1], (1), (2) (3), etc.
    .replace(/\[\d+\]/g, '')
    .replace(/\(\d+\)/g, '')
    // MO literal \n
    .replace(/\\n/g, '\n')
    // Excessive whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------------------------------------------------------------------------
// Raw input type
// ---------------------------------------------------------------------------

export interface RawSpeciesData {
  id: string;
  scientific_name: string;
  common_name: string;
  region: string[];
  wikidata?: WikidataResult;
  mo?: MOResult;
  wikipedia?: WikipediaResult;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Pick the first non-null / non-undefined value. */
function coalesce<T>(...values: Array<T | null | undefined>): T | undefined {
  for (const v of values) {
    if (v !== null && v !== undefined) return v;
  }
  return undefined;
}

/**
 * Determine stipe properties from Wikidata's stipeCharacter label.
 * Wikidata encodes ring/volva presence as descriptive labels like
 * "ring present", "volva", "bare", etc.
 */
function parseStipeCharacter(raw: string | null): {
  ring: boolean;
  volva: boolean;
} {
  if (!raw) return { ring: false, volva: false };
  const lower = raw.toLowerCase();
  return {
    ring: /ring|annul/i.test(lower),
    volva: /volva|cup/i.test(lower),
  };
}

/**
 * Determine substrate from Wikidata's ecologicalType and MO habitat text.
 * Combines both sources, deduplicates.
 */
function mergeSubstrate(
  wikidataEco: string | null,
  moHabitat: string | null,
  wpHabitat: string | null,
): Substrate[] {
  const parts: string[] = [];
  if (wikidataEco) parts.push(wikidataEco);
  if (moHabitat) parts.push(moHabitat);
  if (wpHabitat) parts.push(wpHabitat);

  if (parts.length === 0) return ['soil'];

  const combined = parts.join(', ');
  return mapSubstrate(combined);
}

/**
 * Guard edibility values: never auto-set to 'choice' or 'edible'.
 * If the raw source says it's 'choice' or 'edible', downgrade to 'caution'
 * so a human must manually approve.
 */
function safeEdibility(mapped: Edibility): Edibility {
  if (mapped === 'choice' || mapped === 'edible') {
    return 'caution';
  }
  return mapped;
}

// ---------------------------------------------------------------------------
// Main merge function
// ---------------------------------------------------------------------------

/**
 * Merge data from all sources into a partial Species object.
 *
 * Priority: Wikidata > MO > Wikipedia (for structured fields).
 * Prose-based fields (key_features, safety_warnings, etc.) come primarily
 * from MO descriptions since they have the richest text.
 */
export function mergeSpecies(
  raw: RawSpeciesData,
  speciesIndex?: Map<string, string>,
): Partial<Species> {
  const { id, scientific_name, common_name, region, wikidata, mo, wikipedia } = raw;

  // ---- Cleaned MO text (strip wiki markup before extraction) ----
  const moGenDesc = cleanMOText(mo?.generalDescription);
  const moDiagDesc = cleanMOText(mo?.diagnosticDescription);
  const moHabitat = cleanMOText(mo?.habitat);
  const moDistribution = cleanMOText(mo?.distribution);
  const moLookAlikes = cleanMOText(mo?.lookAlikes);
  const moNotes = cleanMOText(mo?.notes);

  // ---- Edibility (safety-critical, conservative) ----
  const rawEdibility = coalesce(
    wikidata?.edibility,
    wikipedia?.edibility,
  );
  const edibility: Edibility = rawEdibility
    ? safeEdibility(mapEdibility(rawEdibility))
    : 'caution';

  // ---- Cap shape ----
  const rawCapShape = coalesce(wikidata?.capShape);
  const capShape: CapShape[] = rawCapShape ? mapCapShape(rawCapShape) : ['convex'];

  // ---- Hymenium ----
  const rawHymenium = coalesce(wikidata?.hymeniumType);
  const hymeniumType: HymeniumType = rawHymenium
    ? (mapHymeniumType(rawHymenium) ?? 'gills')
    : 'gills';

  const rawGillAttachment = coalesce(wikidata?.hymeniumAttachment);
  const gillAttachment: GillAttachment | undefined = rawGillAttachment
    ? (mapGillAttachment(rawGillAttachment) ?? undefined)
    : undefined;

  // ---- Stipe (ring / volva) ----
  const stipeInfo = parseStipeCharacter(wikidata?.stipeCharacter ?? null);

  // ---- Spore print color ----
  const rawSporePrint = coalesce(wikidata?.sporePrintColor);
  const sporePrintColors: string[] = rawSporePrint
    ? resolveColors([rawSporePrint])
    : [];

  // ---- Substrate / habitat ----
  const substrate = mergeSubstrate(
    wikidata?.ecologicalType ?? null,
    moHabitat || null,
    wikipedia?.habitat ?? null,
  );

  // ---- Smell ----
  const moSmell = moDiagDesc
    ? extractSmell(moDiagDesc)
    : null;
  const rawSmellText = coalesce(moSmell);
  const smell: SmellType = rawSmellText ? mapSmell(rawSmellText) : 'none';

  // ---- Cap colors (from spore print color or defaults) ----
  // Cap color is hard to auto-derive -- we use empty array as default
  const capColors: string[] = [];

  // ---- Size range ----
  const sizeRange: [number, number] = (moDiagDesc
    ? extractSizeRange(moDiagDesc)
    : null) ?? (moGenDesc ? extractSizeRange(moGenDesc) : null) ?? [0, 0];

  // ---- Key features (from MO diagnostic, fallback to general, then Wikipedia) ----
  let keyFeatures: string[] = moDiagDesc
    ? extractKeyFeatures(moDiagDesc)
    : [];
  if (!keyFeatures.length && moGenDesc) {
    keyFeatures = extractKeyFeatures(moGenDesc);
  }
  if (!keyFeatures.length && wikipedia?.description) {
    keyFeatures = extractKeyFeatures(wikipedia.description);
  }
  if (!keyFeatures.length) {
    keyFeatures = [`${common_name} (${scientific_name})`];
  }

  // ---- Safety warnings ----
  const safetyWarnings: string[] = [];
  if (wikipedia?.toxicity) {
    safetyWarnings.push(...extractSafetyWarnings(wikipedia.toxicity, edibility));
  }
  if (moDiagDesc) {
    safetyWarnings.push(...extractSafetyWarnings(moDiagDesc, edibility));
  }

  // ---- Other features (from MO general description) ----
  const otherFeatures: string[] = moGenDesc
    ? extractOtherFeatures(moGenDesc)
    : [];

  // ---- Lookalikes ----
  const lookalikeIndex = speciesIndex ?? new Map<string, string>();
  if (!lookalikeIndex.has(scientific_name)) {
    lookalikeIndex.set(scientific_name, id);
  }

  const lookalikes: Lookalike[] = moLookAlikes
    ? parseLookalikes(moLookAlikes, lookalikeIndex)
    : [];

  // ---- Where / habitat text ----
  const where: string = coalesce(
    moHabitat || undefined,
    wikipedia?.habitat,
  ) ?? 'Unknown';

  // ---- Season (from MO distribution or default) ----
  const season: string = moDistribution || 'Unknown';

  // ---- Notes ----
  const notes: string = coalesce(
    moNotes || undefined,
    wikipedia?.description,
  ) ?? '';

  // ---- Flesh defaults ----
  const fleshColors: string[] = [];
  const fleshColorChange: FleshColorChange = 'none';

  // ---- Bruising defaults ----
  const bruises = false;

  // ---- Build the species object ----
  const species: Partial<Species> = {
    id,
    common_name,
    scientific_name,
    key_features: keyFeatures,
    other_features: otherFeatures,
    where,
    edibility,
    season,
    region,
    notes,
    lookalikes,
    observable_traits: {
      habitat: {
        substrate,
      },
      cap: {
        shape: capShape,
        color_hex: capColors,
        size_range_cm: sizeRange,
      },
      hymenium: {
        type: hymeniumType,
        ...(gillAttachment ? { gill_attachment: gillAttachment } : {}),
      },
      stalk: {
        present: true,
        ring: stipeInfo.ring,
        volva: stipeInfo.volva,
      },
      flesh: {
        color_hex: fleshColors,
        color_change: fleshColorChange,
      },
      spore_print: {
        color_hex: sporePrintColors,
      },
      smell,
      bruising: {
        bruises,
      },
    },
    safety_warnings: safetyWarnings,
  };

  return species;
}

/**
 * Identify gaps (missing or low-confidence fields) in a merged species.
 * Returns an array of field path strings that are empty, default, or missing.
 */
export function identifyGaps(species: Partial<Species>): string[] {
  const gaps: string[] = [];
  const t = species.observable_traits;

  if (!species.key_features?.length) gaps.push('key_features');
  if (!species.other_features?.length) gaps.push('other_features');
  if (!species.where || species.where === 'Unknown') gaps.push('where');
  if (species.edibility === 'caution') gaps.push('edibility (defaulted to caution)');
  if (!species.season || species.season === 'Unknown') gaps.push('season');
  if (!species.notes) gaps.push('notes');
  if (!species.lookalikes?.length) gaps.push('lookalikes');
  if (!species.safety_warnings?.length) gaps.push('safety_warnings');

  if (t) {
    if (!t.habitat?.substrate?.length) gaps.push('observable_traits.habitat.substrate');
    if (!t.cap?.color_hex?.length) gaps.push('observable_traits.cap.color_hex');
    const sr = t.cap?.size_range_cm;
    if (!sr || (sr[0] === 0 && sr[1] === 0)) gaps.push('observable_traits.cap.size_range_cm');
    if (!t.hymenium?.type) gaps.push('observable_traits.hymenium.type');
    if (!t.flesh?.color_hex?.length) gaps.push('observable_traits.flesh.color_hex');
    if (!t.spore_print?.color_hex?.length) gaps.push('observable_traits.spore_print.color_hex');
    if (t.smell === 'none') gaps.push('observable_traits.smell (defaulted to none)');
  } else {
    gaps.push('observable_traits (missing entirely)');
  }

  return gaps;
}
