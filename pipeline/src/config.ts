import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PIPELINE_ROOT = path.resolve(__dirname, '..');
const APP_ROOT = path.resolve(PIPELINE_ROOT, '..');

export const config = {
  paths: {
    pipelineRoot: PIPELINE_ROOT,
    appRoot: APP_ROOT,
    speciesList: path.join(PIPELINE_ROOT, 'species-list.json'),
    enumMaps: path.join(PIPELINE_ROOT, 'enum-maps.json'),
    colorMap: path.join(PIPELINE_ROOT, 'color-map.json'),
    manifest: path.join(PIPELINE_ROOT, 'manifest.json'),
    cache: path.join(PIPELINE_ROOT, 'cache'),
    moCache: path.join(PIPELINE_ROOT, 'cache', 'mo'),
    reports: path.join(PIPELINE_ROOT, 'reports'),
    speciesOutput: path.join(APP_ROOT, 'src', 'data', 'species'),
    speciesIndex: path.join(APP_ROOT, 'src', 'data', 'species', 'index.ts'),
    typesDir: path.join(APP_ROOT, 'src', 'types'),
  },

  api: {
    wikidata: {
      endpoint: 'https://query.wikidata.org/sparql',
      batchSize: 20,
      userAgent: 'SporadicPipeline/1.0 (https://github.com/benjithedalilama/sporadic; data pipeline)',
    },
    mushroomObserver: {
      namesUrl: 'https://mushroomobserver.org/names.csv',
      descriptionsUrl: 'https://mushroomobserver.org/name_descriptions.csv',
    },
    wikipedia: {
      endpoint: 'https://en.wikipedia.org/w/api.php',
      userAgent: 'SporadicPipeline/1.0 (https://github.com/benjithedalilama/sporadic; data pipeline)',
    },
  },

  rateLimits: {
    wikidata: { concurrency: 1, intervalMs: 1000 },
    mushroomObserver: { concurrency: 1, intervalMs: 500 },
    wikipedia: { concurrency: 1, intervalMs: 1000 },
  },

  cache: {
    ttlMs: 24 * 60 * 60 * 1000, // 24 hours
  },
} as const;
