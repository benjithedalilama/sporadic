import fs from 'node:fs';
import path from 'node:path';
import Papa from 'papaparse';
import { config } from '../config.js';
import { rateLimited } from '../util/rate-limiter.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface MOResult {
  scientificName: string;
  generalDescription: string | null;
  diagnosticDescription: string | null;
  habitat: string | null;
  distribution: string | null;
  lookAlikes: string | null;
  uses: string | null;
  notes: string | null;
}

/** Represents a row in `names.csv`. */
interface NamesRow {
  id: string;
  text_name: string;
  [key: string]: string;
}

/** Represents a row in `name_descriptions.csv`. */
interface DescriptionRow {
  name_id: string;
  general_description: string;
  diagnostic_description: string;
  habitat: string;
  distribution: string;
  look_alikes: string;
  uses: string;
  notes: string;
  [key: string]: string;
}

// ---------------------------------------------------------------------------
// File helpers
// ---------------------------------------------------------------------------

function csvPath(filename: string): string {
  return path.join(config.paths.moCache, filename);
}

function csvExists(filename: string): boolean {
  return fs.existsSync(csvPath(filename));
}

// ---------------------------------------------------------------------------
// CSV download
// ---------------------------------------------------------------------------

/**
 * Download Mushroom Observer CSV dumps (names.csv and name_descriptions.csv)
 * if they are not already present in the local cache directory.
 *
 * Downloads are rate-limited via the 'mushroom-observer' queue.
 */
export async function downloadMOCsvs(): Promise<void> {
  fs.mkdirSync(config.paths.moCache, { recursive: true });

  const downloads: Array<{ url: string; filename: string }> = [
    { url: config.api.mushroomObserver.namesUrl, filename: 'names.csv' },
    {
      url: config.api.mushroomObserver.descriptionsUrl,
      filename: 'name_descriptions.csv',
    },
  ];

  for (const { url, filename } of downloads) {
    if (csvExists(filename)) {
      console.log(`[mushroom-observer] ${filename} already cached, skipping download`);
      continue;
    }

    console.log(`[mushroom-observer] Downloading ${filename}...`);

    await rateLimited(
      'mushroom-observer',
      config.rateLimits.mushroomObserver,
      async () => {
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'SporadicPipeline/1.0 (https://github.com/benjithedalilama/sporadic; data pipeline)',
          },
        });

        if (!response.ok) {
          throw new Error(
            `Failed to download ${filename}: HTTP ${response.status} ${response.statusText}`,
          );
        }

        const dest = csvPath(filename);
        const body = response.body;
        if (!body) {
          throw new Error(`No response body for ${filename}`);
        }

        // Stream the response body to disk to avoid loading huge files into
        // memory all at once.
        const writer = fs.createWriteStream(dest);
        // Node 18+ Readable.fromWeb
        const { Readable } = await import('node:stream');
        const nodeStream = Readable.fromWeb(body as any);
        await new Promise<void>((resolve, reject) => {
          nodeStream.pipe(writer);
          writer.on('finish', resolve);
          writer.on('error', reject);
          nodeStream.on('error', reject);
        });

        console.log(`[mushroom-observer] Saved ${filename}`);
      },
    );
  }
}

// ---------------------------------------------------------------------------
// CSV parsing helpers (streaming via papaparse)
// ---------------------------------------------------------------------------

/**
 * Stream-parse a CSV file row-by-row, calling `onRow` for each record.
 * Uses papaparse's streaming mode so very large files (>100 MB) don't need to
 * fit in memory at once.
 */
function streamParseCsv<T extends Record<string, string>>(
  filePath: string,
  onRow: (row: T) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const readStream = fs.createReadStream(filePath, { encoding: 'utf-8' });

    Papa.parse<T>(readStream, {
      header: true,
      delimiter: '\t',
      skipEmptyLines: true,
      step(results) {
        if (results.errors.length > 0) {
          // Silently skip malformed rows -- MO CSV exports have many quirks
        }
        if (results.data) {
          onRow(results.data);
        }
      },
      complete() {
        resolve();
      },
      error(err: Error) {
        reject(err);
      },
    });
  });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Load Mushroom Observer CSV data and return parsed results keyed by
 * lowercased scientific name.
 *
 * This function expects that `downloadMOCsvs()` has been called first so that
 * the CSV files exist in the cache directory.
 */
export async function loadMushroomObserverData(): Promise<
  Map<string, MOResult>
> {
  const namesFile = csvPath('names.csv');
  const descriptionsFile = csvPath('name_descriptions.csv');

  if (!fs.existsSync(namesFile)) {
    console.warn('[mushroom-observer] names.csv not found -- run downloadMOCsvs() first');
    return new Map();
  }

  if (!fs.existsSync(descriptionsFile)) {
    console.warn(
      '[mushroom-observer] name_descriptions.csv not found -- run downloadMOCsvs() first',
    );
    return new Map();
  }

  // Step 1: Build a name_id -> scientific name index from names.csv
  console.log('[mushroom-observer] Indexing names.csv...');
  const idToName = new Map<string, string>();
  await streamParseCsv<NamesRow>(namesFile, (row) => {
    const id = row.id?.trim();
    const name = row.text_name?.trim();
    if (id && name) {
      idToName.set(id, name);
    }
  });
  console.log(`[mushroom-observer] Indexed ${idToName.size} names`);

  // Step 2: Parse name_descriptions.csv and build the result map
  console.log('[mushroom-observer] Parsing name_descriptions.csv...');
  const results = new Map<string, MOResult>();

  await streamParseCsv<DescriptionRow>(descriptionsFile, (row) => {
    const nameId = row.name_id?.trim();
    if (!nameId) return;

    const scientificName = idToName.get(nameId);
    if (!scientificName) return;

    const key = scientificName.toLowerCase();

    // If we already have an entry for this species, skip duplicates
    // (keep the first description encountered).
    if (results.has(key)) return;

    results.set(key, {
      scientificName,
      generalDescription: nonEmpty(row.general_description),
      diagnosticDescription: nonEmpty(row.diagnostic_description),
      habitat: nonEmpty(row.habitat),
      distribution: nonEmpty(row.distribution),
      lookAlikes: nonEmpty(row.look_alikes),
      uses: nonEmpty(row.uses),
      notes: nonEmpty(row.notes),
    });
  });

  console.log(`[mushroom-observer] Parsed ${results.size} species descriptions`);
  return results;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Return trimmed string or null if empty / whitespace-only / 'NULL'. */
function nonEmpty(value: string | undefined | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed === 'NULL') return null;
  // MO CSVs use literal \n and \r\n within fields
  return trimmed.replace(/\\r\\n|\\n|\\r/g, '\n').replace(/\r\n|\r/g, '\n');
}
