/**
 * writer.ts
 *
 * Writes validated Species JSON files to the app's data directory.
 * Respects manual field locks defined in manifest.json so that
 * human-curated fields are never overwritten by pipeline runs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import type { Species } from '../transform/species-types.js';

// ---------------------------------------------------------------------------
// Manifest types
// ---------------------------------------------------------------------------

interface ManifestSpeciesEntry {
  locked_fields: string[];
  last_auto_run: string | null;
  manual_review: boolean;
}

interface Manifest {
  _comment?: string;
  species: Record<string, ManifestSpeciesEntry>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Read and parse the manifest file. */
function readManifest(): Manifest {
  try {
    const raw = fs.readFileSync(config.paths.manifest, 'utf-8');
    return JSON.parse(raw) as Manifest;
  } catch {
    return { species: {} };
  }
}

/** Write the manifest file back to disk. */
function writeManifest(manifest: Manifest): void {
  fs.writeFileSync(
    config.paths.manifest,
    JSON.stringify(manifest, null, 2) + '\n',
    'utf-8',
  );
}

/**
 * Convert a species id to its JSON filename.
 * IDs use underscores (e.g. "death_cap"), filenames use hyphens ("death-cap.json").
 */
function idToFilename(id: string): string {
  return id.replace(/_/g, '-') + '.json';
}

/**
 * Get a nested value from an object using a dot-separated key path.
 * e.g. getNestedValue(obj, 'observable_traits.cap.shape')
 */
function getNestedValue(obj: Record<string, unknown>, keyPath: string): unknown {
  const keys = keyPath.split('.');
  let current: unknown = obj;
  for (const key of keys) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

/**
 * Set a nested value on an object using a dot-separated key path.
 * Creates intermediate objects as needed.
 */
function setNestedValue(
  obj: Record<string, unknown>,
  keyPath: string,
  value: unknown,
): void {
  const keys = keyPath.split('.');
  let current: Record<string, unknown> = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (
      current[key] === null ||
      current[key] === undefined ||
      typeof current[key] !== 'object'
    ) {
      current[key] = {};
    }
    current = current[key] as Record<string, unknown>;
  }
  current[keys[keys.length - 1]] = value;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Write a Species object to its JSON file in the species output directory.
 *
 * @param species - The validated Species object to write.
 * @param force   - If true, overwrite all fields including locked ones.
 */
export function writeSpeciesJson(species: Species, force: boolean): void {
  const filename = idToFilename(species.id);
  const outputPath = path.join(config.paths.speciesOutput, filename);
  const manifest = readManifest();

  // Ensure the output directory exists
  fs.mkdirSync(config.paths.speciesOutput, { recursive: true });

  const speciesEntry = manifest.species[species.id];
  const lockedFields = speciesEntry?.locked_fields ?? [];

  let dataToWrite: Record<string, unknown> = species as unknown as Record<string, unknown>;

  // If the file exists, has locked fields, and we're not forcing, preserve locked values
  if (
    !force &&
    lockedFields.length > 0 &&
    fs.existsSync(outputPath)
  ) {
    try {
      const existingRaw = fs.readFileSync(outputPath, 'utf-8');
      const existing = JSON.parse(existingRaw) as Record<string, unknown>;

      // Deep clone the new data so we don't mutate the input
      dataToWrite = JSON.parse(JSON.stringify(species)) as Record<string, unknown>;

      // For each locked field, restore the existing value
      for (const field of lockedFields) {
        const existingValue = getNestedValue(existing, field);
        if (existingValue !== undefined) {
          setNestedValue(dataToWrite, field, existingValue);
        }
      }
    } catch (err) {
      console.warn(
        `[writer] Failed to read existing file for locked field preservation: ${outputPath}`,
        err instanceof Error ? err.message : err,
      );
      // Fall through and write the new data as-is
    }
  }

  // Write JSON with 2-space indentation + trailing newline
  const json = JSON.stringify(dataToWrite, null, 2) + '\n';
  fs.writeFileSync(outputPath, json, 'utf-8');
  console.log(`[writer] Wrote ${filename}`);

  // Update manifest with last_auto_run timestamp
  if (!manifest.species[species.id]) {
    manifest.species[species.id] = {
      locked_fields: [],
      last_auto_run: null,
      manual_review: false,
    };
  }
  manifest.species[species.id].last_auto_run = new Date().toISOString();
  writeManifest(manifest);
}

/**
 * Lock specific fields for a species in the manifest.
 *
 * @param speciesId - The species ID (e.g. "death_cap").
 * @param fields    - Array of field names to lock.
 */
export function lockFields(speciesId: string, fields: string[]): void {
  const manifest = readManifest();

  if (!manifest.species[speciesId]) {
    manifest.species[speciesId] = {
      locked_fields: [],
      last_auto_run: null,
      manual_review: false,
    };
  }

  const existing = new Set(manifest.species[speciesId].locked_fields);
  for (const field of fields) {
    existing.add(field);
  }

  manifest.species[speciesId].locked_fields = [...existing];
  writeManifest(manifest);

  console.log(
    `[writer] Locked fields for ${speciesId}: ${[...existing].join(', ')}`,
  );
}
