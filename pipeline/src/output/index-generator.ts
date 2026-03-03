/**
 * index-generator.ts
 *
 * Auto-generates the barrel file `src/data/species/index.ts` that
 * re-exports all species JSON files as typed constants.
 *
 * IMPORTANT: Metro bundler requires static imports -- no dynamic require()
 * or import() allowed. All imports are generated as static import statements.
 */

import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Convert a species filename or id to camelCase.
 * Handles both hyphens and underscores as word separators.
 *
 * Examples:
 *   "death-cap"    -> "deathCap"
 *   "death_cap"    -> "deathCap"
 *   "chanterelle"  -> "chanterelle"
 *   "chicken-of-the-woods" -> "chickenOfTheWoods"
 */
function toCamelCase(str: string): string {
  return str
    .split(/[-_]/)
    .map((word, index) => {
      if (index === 0) return word.toLowerCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join('');
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Read all .json species files from the output directory and generate
 * the barrel file at `src/data/species/index.ts`.
 *
 * The generated file matches the pattern from the existing hand-written
 * index.ts, with static imports, typed exports, and lookup utilities.
 */
export function generateSpeciesIndex(): void {
  const outputDir = config.paths.speciesOutput;
  const indexPath = config.paths.speciesIndex;

  // Find all .json files in the species output directory
  const jsonFiles = fs
    .readdirSync(outputDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  if (jsonFiles.length === 0) {
    console.warn('[index-generator] No species JSON files found -- skipping index generation');
    return;
  }

  // Build species entries: for each json file derive the import name,
  // export name, and filename
  const entries = jsonFiles.map((filename) => {
    const baseName = filename.replace('.json', '');
    const camelName = toCamelCase(baseName);
    return {
      filename,
      importName: camelName + 'Data',
      exportName: camelName,
    };
  });

  // ---- Build the file content ----

  const lines: string[] = [];

  // Type import
  lines.push("import type { Species } from '../../types/species';");
  lines.push('');

  // Static imports (sorted alphabetically by import name)
  const sortedEntries = [...entries].sort((a, b) =>
    a.importName.localeCompare(b.importName),
  );

  for (const entry of sortedEntries) {
    lines.push(`import ${entry.importName} from './${entry.filename}';`);
  }
  lines.push('');

  // Typed exports
  for (const entry of sortedEntries) {
    lines.push(
      `export const ${entry.exportName}: Species = ${entry.importName} as unknown as Species;`,
    );
  }
  lines.push('');

  // allSpecies array
  const exportNames = sortedEntries.map((e) => e.exportName);
  lines.push(`const allSpecies: Species[] = [${exportNames.join(', ')}];`);
  lines.push('');

  // speciesById Map
  lines.push('const speciesById = new Map<string, Species>(');
  lines.push("  allSpecies.map((s) => [s.id, s])");
  lines.push(');');
  lines.push('');

  // getSpeciesById function
  lines.push('export function getSpeciesById(id: string): Species | undefined {');
  lines.push('  return speciesById.get(id);');
  lines.push('}');
  lines.push('');

  // getAllSpecies function
  lines.push('export function getAllSpecies(): Species[] {');
  lines.push('  return allSpecies;');
  lines.push('}');
  lines.push('');

  // Write the file
  const content = lines.join('\n');
  fs.writeFileSync(indexPath, content, 'utf-8');

  console.log(
    `[index-generator] Generated ${indexPath} with ${entries.length} species`,
  );
}
