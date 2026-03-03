#!/usr/bin/env node
/**
 * cli.ts
 *
 * CLI entry point for the Sporadic species data pipeline.
 * Uses commander for argument parsing.
 *
 * Commands:
 *   fetch --all               Fetch all species from species-list.json
 *   fetch --species <id>      Fetch single species by id
 *   fetch --force             Force overwrite all fields (ignore manifest locks)
 *   report                    Generate gap report from existing JSON files
 *   generate-index            Regenerate the barrel file only
 *   validate                  Validate all existing species JSON files
 *   lock --species <id> --fields <comma-separated>  Lock fields in manifest
 */

import fs from 'node:fs';
import path from 'node:path';
import { Command } from 'commander';
import { config } from './config.js';

// Sources
import { fetchWikidataSpecies } from './sources/wikidata.js';
import type { WikidataResult } from './sources/wikidata.js';
import {
  downloadMOCsvs,
  loadMushroomObserverData,
} from './sources/mushroom-observer.js';
import type { MOResult } from './sources/mushroom-observer.js';
import { fetchWikipediaArticle } from './sources/wikipedia.js';
import type { WikipediaResult } from './sources/wikipedia.js';

// Transforms
import { mergeSpecies, identifyGaps } from './transform/merge.js';
import type { RawSpeciesData } from './transform/merge.js';
import { validateSpecies } from './transform/schema-validator.js';

// Output
import { writeSpeciesJson, lockFields } from './output/writer.js';
import { generateSpeciesIndex } from './output/index-generator.js';
import { generateGapReport } from './output/gap-report.js';
import type { GapEntry } from './output/gap-report.js';

// Types
import type { Species } from './transform/species-types.js';

// ---------------------------------------------------------------------------
// Species list entry type
// ---------------------------------------------------------------------------

interface SpeciesListEntry {
  id: string;
  scientific_name: string;
  common_name: string;
  wikidata_qid: string;
  region: string[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let verbose = false;

function log(msg: string): void {
  console.log(msg);
}

function debug(msg: string): void {
  if (verbose) console.log(`  [debug] ${msg}`);
}

/** Load the species-list.json file. */
function loadSpeciesList(): SpeciesListEntry[] {
  try {
    const raw = fs.readFileSync(config.paths.speciesList, 'utf-8');
    return JSON.parse(raw) as SpeciesListEntry[];
  } catch (err) {
    console.error(
      `Failed to load species list from ${config.paths.speciesList}:`,
      err instanceof Error ? err.message : err,
    );
    process.exit(1);
  }
}

/** Build a species index (scientific_name -> species_id) for lookalike linking. */
function buildSpeciesIndex(
  speciesList: SpeciesListEntry[],
): Map<string, string> {
  const index = new Map<string, string>();
  for (const entry of speciesList) {
    index.set(entry.scientific_name, entry.id);
    index.set(entry.scientific_name.toLowerCase(), entry.id);
  }
  return index;
}

// ---------------------------------------------------------------------------
// Core pipeline functions
// ---------------------------------------------------------------------------

/**
 * Process a single species through the full pipeline:
 * fetch -> merge -> validate -> write.
 */
async function processSpecies(
  entry: SpeciesListEntry,
  wikidataMap: Map<string, WikidataResult>,
  moMap: Map<string, MOResult>,
  speciesIndex: Map<string, string>,
  force: boolean,
): Promise<GapEntry> {
  debug(`Processing ${entry.common_name} (${entry.id})`);

  // 1. Gather data from all sources
  const wikidata = wikidataMap.get(entry.wikidata_qid);
  const mo = moMap.get(entry.scientific_name.toLowerCase());

  let wikipedia: WikipediaResult | null = null;
  try {
    wikipedia = await fetchWikipediaArticle(entry.scientific_name);
  } catch (err) {
    console.warn(
      `[cli] Wikipedia fetch failed for ${entry.scientific_name}:`,
      err instanceof Error ? err.message : err,
    );
  }

  // 2. Build raw data structure
  const raw: RawSpeciesData = {
    id: entry.id,
    scientific_name: entry.scientific_name,
    common_name: entry.common_name,
    region: entry.region,
    wikidata: wikidata ?? undefined,
    mo: mo ?? undefined,
    wikipedia: wikipedia ?? undefined,
  };

  // 3. Merge all sources
  const merged = mergeSpecies(raw, speciesIndex);

  // 4. Identify gaps before validation
  const gaps = identifyGaps(merged);

  // 5. Validate with Zod schema
  const validation = validateSpecies(merged);

  if (validation.success && validation.data) {
    // 6. Write JSON (respect manifest locks unless forced)
    writeSpeciesJson(validation.data, force);
    debug(`Validated and wrote ${entry.id}`);
  } else {
    console.warn(
      `[cli] Validation failed for ${entry.id}:`,
      validation.errors?.join('; '),
    );
    // Still track gaps even if validation fails
    if (validation.errors) {
      gaps.push(...validation.errors.map((e) => `validation: ${e}`));
    }
  }

  return {
    id: entry.id,
    data: merged,
    gaps,
  };
}

// ---------------------------------------------------------------------------
// Command implementations
// ---------------------------------------------------------------------------

async function fetchCommand(options: {
  all?: boolean;
  species?: string;
  force?: boolean;
}): Promise<void> {
  const speciesList = loadSpeciesList();
  const force = options.force ?? false;

  // Determine which species to process
  let targets: SpeciesListEntry[];
  if (options.species) {
    const target = speciesList.find((s) => s.id === options.species);
    if (!target) {
      console.error(`Species not found in species-list.json: ${options.species}`);
      process.exit(1);
    }
    targets = [target];
  } else {
    targets = speciesList;
  }

  log(`Processing ${targets.length} species...`);

  // 1. Fetch Wikidata (batch by QIDs)
  const qids = targets.map((t) => t.wikidata_qid);
  log('[1/4] Fetching Wikidata...');
  const wikidataMap = await fetchWikidataSpecies(qids);
  log(`  Got ${wikidataMap.size} Wikidata results`);

  // 2. Download and load MO CSVs (non-fatal — continue with other sources if MO unavailable)
  log('[2/4] Loading Mushroom Observer data...');
  let moMap = new Map<string, MOResult>();
  try {
    await downloadMOCsvs();
    moMap = await loadMushroomObserverData();
    log(`  Loaded ${moMap.size} MO descriptions`);
  } catch (err) {
    console.warn(
      `  MO data unavailable (continuing without it): ${err instanceof Error ? err.message : err}`,
    );
  }

  // 3. Process each species (Wikipedia fetched individually with rate limiting)
  log('[3/4] Processing species...');
  const speciesIndex = buildSpeciesIndex(speciesList);
  const gapEntries: GapEntry[] = [];

  for (let i = 0; i < targets.length; i++) {
    const entry = targets[i];
    log(`[${i + 1}/${targets.length}] Processing ${entry.common_name}...`);

    try {
      const gapEntry = await processSpecies(entry, wikidataMap, moMap, speciesIndex, force);
      gapEntries.push(gapEntry);
    } catch (err) {
      console.error(
        `[cli] Failed to process ${entry.id}:`,
        err instanceof Error ? err.message : err,
      );
      gapEntries.push({
        id: entry.id,
        data: { id: entry.id, common_name: entry.common_name },
        gaps: [`processing error: ${err instanceof Error ? err.message : String(err)}`],
      });
    }
  }

  // 4. Generate index and gap report
  log('[4/4] Generating outputs...');
  generateSpeciesIndex();
  generateGapReport(gapEntries);

  log('Done!');
}

function reportCommand(): void {
  log('Generating gap report from existing species JSON files...');

  const outputDir = config.paths.speciesOutput;
  const jsonFiles = fs
    .readdirSync(outputDir)
    .filter((f) => f.endsWith('.json'));

  if (jsonFiles.length === 0) {
    console.warn('No species JSON files found. Run fetch first.');
    return;
  }

  const gapEntries: GapEntry[] = [];

  for (const filename of jsonFiles) {
    const filePath = path.join(outputDir, filename);
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(raw) as Partial<Species>;
      const id = data.id ?? filename.replace('.json', '').replace(/-/g, '_');

      const validation = validateSpecies(data);
      const gaps = identifyGaps(data);

      if (!validation.success && validation.errors) {
        gaps.push(...validation.errors.map((e) => `validation: ${e}`));
      }

      gapEntries.push({ id, data, gaps });
    } catch (err) {
      console.error(
        `Failed to read ${filename}:`,
        err instanceof Error ? err.message : err,
      );
    }
  }

  generateGapReport(gapEntries);
  log('Done!');
}

function generateIndexCommand(): void {
  log('Regenerating species index...');
  generateSpeciesIndex();
  log('Done!');
}

function validateCommand(): void {
  log('Validating all species JSON files...');

  const outputDir = config.paths.speciesOutput;
  const jsonFiles = fs
    .readdirSync(outputDir)
    .filter((f) => f.endsWith('.json'));

  if (jsonFiles.length === 0) {
    console.warn('No species JSON files found.');
    process.exit(1);
  }

  let passed = 0;
  let failed = 0;

  for (const filename of jsonFiles) {
    const filePath = path.join(outputDir, filename);
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(raw);
      const result = validateSpecies(data);

      if (result.success) {
        log(`  PASS  ${filename}`);
        passed++;
      } else {
        log(`  FAIL  ${filename}`);
        for (const err of result.errors ?? []) {
          log(`        - ${err}`);
        }
        failed++;
      }
    } catch (err) {
      log(`  ERROR ${filename}: ${err instanceof Error ? err.message : err}`);
      failed++;
    }
  }

  log('');
  log(`Results: ${passed} passed, ${failed} failed, ${jsonFiles.length} total`);

  if (failed > 0) {
    process.exit(1);
  }
}

function lockCommand(options: { species?: string; fields?: string }): void {
  if (!options.species) {
    console.error('--species is required');
    process.exit(1);
  }
  if (!options.fields) {
    console.error('--fields is required');
    process.exit(1);
  }

  const fields = options.fields.split(',').map((f) => f.trim()).filter(Boolean);

  if (fields.length === 0) {
    console.error('No valid fields provided');
    process.exit(1);
  }

  lockFields(options.species, fields);
  log('Done!');
}

// ---------------------------------------------------------------------------
// CLI setup
// ---------------------------------------------------------------------------

const program = new Command();

program
  .name('sporadic-pipeline')
  .description('Data pipeline for fetching and transforming mushroom species data')
  .version('1.0.0')
  .option('--verbose', 'Enable debug logging', false);

program.hook('preAction', (thisCommand) => {
  verbose = thisCommand.opts().verbose ?? false;
});

program
  .command('fetch')
  .description('Fetch species data from external sources')
  .option('--all', 'Fetch all species from species-list.json')
  .option('--species <id>', 'Fetch a single species by id')
  .option('--force', 'Force overwrite all fields (ignore manifest locks)')
  .action(async (options) => {
    if (!options.all && !options.species) {
      // Default to --all if neither is specified
      options.all = true;
    }
    try {
      await fetchCommand(options);
    } catch (err) {
      console.error(
        'Fetch failed:',
        err instanceof Error ? err.message : err,
      );
      if (verbose && err instanceof Error) {
        console.error(err.stack);
      }
      process.exit(1);
    }
  });

program
  .command('report')
  .description('Generate gap report from existing JSON files (no fetching)')
  .action(() => {
    try {
      reportCommand();
    } catch (err) {
      console.error(
        'Report generation failed:',
        err instanceof Error ? err.message : err,
      );
      process.exit(1);
    }
  });

program
  .command('generate-index')
  .description('Regenerate the barrel file only')
  .action(() => {
    try {
      generateIndexCommand();
    } catch (err) {
      console.error(
        'Index generation failed:',
        err instanceof Error ? err.message : err,
      );
      process.exit(1);
    }
  });

program
  .command('validate')
  .description('Validate all existing species JSON files')
  .action(() => {
    try {
      validateCommand();
    } catch (err) {
      console.error(
        'Validation failed:',
        err instanceof Error ? err.message : err,
      );
      process.exit(1);
    }
  });

program
  .command('lock')
  .description('Lock fields for a species in the manifest')
  .requiredOption('--species <id>', 'Species id')
  .requiredOption('--fields <fields>', 'Comma-separated list of fields to lock')
  .action((options) => {
    try {
      lockCommand(options);
    } catch (err) {
      console.error(
        'Lock failed:',
        err instanceof Error ? err.message : err,
      );
      process.exit(1);
    }
  });

program.parse();
