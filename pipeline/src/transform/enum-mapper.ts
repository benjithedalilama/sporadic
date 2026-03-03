/**
 * enum-mapper.ts
 *
 * Maps raw string values from external data sources (Mushroom Observer,
 * Wikipedia, Wikidata) to the app's enum types defined in species.ts.
 *
 * Loads enum-maps.json at module init and performs case-insensitive,
 * comma-separated matching with sensible defaults.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------- types (mirrored from @app/types/species) ----------

type CapShape = 'convex' | 'flat' | 'umbonate' | 'funnel' | 'bell' | 'conical' | 'irregular';
type HymeniumType = 'gills' | 'pores' | 'teeth' | 'ridges' | 'smooth';
type GillAttachment = 'free' | 'attached' | 'decurrent' | 'notched';
type GillSpacing = 'crowded' | 'close' | 'distant';
type Substrate = 'soil' | 'dead_wood' | 'living_wood' | 'leaf_litter' | 'moss' | 'dung' | 'grass';
type SmellType = 'fruity' | 'mushroomy' | 'anise' | 'fishy' | 'foul' | 'mealy' | 'none' | 'chemical';
type Edibility = 'choice' | 'edible' | 'caution' | 'toxic' | 'deadly';
type FleshColorChange = 'none' | 'yellow' | 'blue' | 'red' | 'brown' | 'black';

// ---------- load enum-maps.json ----------

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENUM_MAPS_PATH = path.resolve(__dirname, '..', '..', 'enum-maps.json');

interface EnumMaps {
  cap_shape: Record<string, string>;
  hymenium_type: Record<string, string>;
  gill_attachment: Record<string, string>;
  gill_spacing: Record<string, string>;
  substrate: Record<string, string>;
  smell: Record<string, string>;
  edibility: Record<string, string>;
  flesh_color_change: Record<string, string>;
  [key: string]: Record<string, string>;
}

let enumMaps: EnumMaps;

try {
  enumMaps = JSON.parse(fs.readFileSync(ENUM_MAPS_PATH, 'utf-8')) as EnumMaps;
} catch (err) {
  console.warn(`[enum-mapper] Failed to load enum-maps.json from ${ENUM_MAPS_PATH}:`, err);
  enumMaps = {
    cap_shape: {},
    hymenium_type: {},
    gill_attachment: {},
    gill_spacing: {},
    substrate: {},
    smell: {},
    edibility: {},
    flesh_color_change: {},
  };
}

// ---------- helpers ----------

/**
 * Build a lower-cased lookup from a section of enum-maps.json.
 */
function buildLookup(section: Record<string, string>): Map<string, string> {
  const map = new Map<string, string>();
  for (const [raw, mapped] of Object.entries(section)) {
    map.set(raw.toLowerCase().trim(), mapped);
  }
  return map;
}

/**
 * Split a raw string on commas / semicolons, trim, and return non-empty parts.
 */
function splitRaw(raw: string): string[] {
  return raw
    .split(/[,;]/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Look up a single token in a lookup map.
 * Tries exact match first, then substring match against map keys.
 */
function lookupOne(token: string, lookup: Map<string, string>): string | undefined {
  const exact = lookup.get(token);
  if (exact !== undefined) return exact;

  // Try substring: if the token contains any key (longest match first)
  const sortedKeys = [...lookup.keys()].sort((a, b) => b.length - a.length);
  for (const key of sortedKeys) {
    if (token.includes(key)) {
      return lookup.get(key);
    }
  }

  return undefined;
}

/**
 * Generic mapper: splits raw on commas, looks up each part, deduplicates.
 */
function mapMulti<T extends string>(raw: string, lookup: Map<string, string>): T[] {
  const parts = splitRaw(raw);
  const results = new Set<string>();

  for (const part of parts) {
    const mapped = lookupOne(part, lookup);
    if (mapped !== undefined) {
      results.add(mapped);
    }
  }

  return [...results] as T[];
}

/**
 * Generic mapper for single-value fields: returns the first match or null.
 */
function mapSingle<T extends string>(raw: string, lookup: Map<string, string>): T | null {
  const parts = splitRaw(raw);

  for (const part of parts) {
    const mapped = lookupOne(part, lookup);
    if (mapped !== undefined) {
      return mapped as T;
    }
  }

  return null;
}

// ---------- pre-built lookups ----------

const capShapeLookup = buildLookup(enumMaps.cap_shape);
const hymeniumTypeLookup = buildLookup(enumMaps.hymenium_type);
const gillAttachmentLookup = buildLookup(enumMaps.gill_attachment);
const gillSpacingLookup = buildLookup(enumMaps.gill_spacing);
const substrateLookup = buildLookup(enumMaps.substrate);
const smellLookup = buildLookup(enumMaps.smell);
const edibilityLookup = buildLookup(enumMaps.edibility);
const fleshColorChangeLookup = buildLookup(enumMaps.flesh_color_change);

// ---------- exported mappers ----------

export function mapCapShape(raw: string): CapShape[] {
  const result = mapMulti<CapShape>(raw, capShapeLookup);
  return result.length > 0 ? result : ['convex'];
}

export function mapHymeniumType(raw: string): HymeniumType | null {
  return mapSingle<HymeniumType>(raw, hymeniumTypeLookup);
}

export function mapGillAttachment(raw: string): GillAttachment | null {
  return mapSingle<GillAttachment>(raw, gillAttachmentLookup);
}

export function mapGillSpacing(raw: string): GillSpacing | null {
  return mapSingle<GillSpacing>(raw, gillSpacingLookup);
}

export function mapSubstrate(raw: string): Substrate[] {
  const result = mapMulti<Substrate>(raw, substrateLookup);
  return result.length > 0 ? result : ['soil'];
}

export function mapSmell(raw: string): SmellType {
  return mapSingle<SmellType>(raw, smellLookup) ?? 'none';
}

export function mapEdibility(raw: string): Edibility {
  return mapSingle<Edibility>(raw, edibilityLookup) ?? 'caution';
}

export function mapFleshColorChange(raw: string): FleshColorChange {
  return mapSingle<FleshColorChange>(raw, fleshColorChangeLookup) ?? 'none';
}
