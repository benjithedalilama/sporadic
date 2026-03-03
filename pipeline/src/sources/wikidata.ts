import { config } from '../config.js';
import { fetchWithRetry } from '../util/http-client.js';
import { rateLimited } from '../util/rate-limiter.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface WikidataResult {
  qid: string;
  scientificName: string | null;
  commonName: string | null;
  edibility: string | null;
  capShape: string | null;
  hymeniumType: string | null;
  hymeniumAttachment: string | null;
  stipeCharacter: string | null;
  sporePrintColor: string | null;
  ecologicalType: string | null;
  image: string | null;
  mycobankId: string | null;
  gbifId: string | null;
  iNaturalistId: string | null;
}

interface SparqlBinding {
  [key: string]: { type: string; value: string } | undefined;
}

interface SparqlResponse {
  results: {
    bindings: SparqlBinding[];
  };
}

// ---------------------------------------------------------------------------
// SPARQL query builder
// ---------------------------------------------------------------------------

/**
 * Build a SPARQL query that fetches taxonomy + morphological properties for a
 * batch of Wikidata QIDs.  Every property is OPTIONAL so missing data never
 * causes the whole row to drop.
 */
function buildSparqlQuery(qids: string[]): string {
  const values = qids.map((q) => `wd:${q}`).join(' ');

  return `
SELECT ?item ?taxonName ?commonName ?edibilityLabel
       ?capShapeLabel ?hymeniumTypeLabel ?hymeniumAttachmentLabel
       ?stipeCharacterLabel ?sporePrintColorLabel ?ecologicalTypeLabel
       ?image ?mycobankId ?gbifId ?iNaturalistId
WHERE {
  VALUES ?item { ${values} }

  # P225 - taxon name
  OPTIONAL { ?item wdt:P225 ?taxonName . }

  # P1843 - taxon common name (English preferred)
  OPTIONAL {
    ?item wdt:P1843 ?commonName .
    FILTER(LANG(?commonName) = "en")
  }

  # Edibility - P789 (applies to taxon) or check for Q182978 concept
  OPTIONAL {
    ?item wdt:P789 ?edibility .
    ?edibility rdfs:label ?edibilityLabel .
    FILTER(LANG(?edibilityLabel) = "en")
  }

  # P784 - cap shape
  OPTIONAL {
    ?item wdt:P784 ?capShape .
    ?capShape rdfs:label ?capShapeLabel .
    FILTER(LANG(?capShapeLabel) = "en")
  }

  # P783 - hymenium type
  OPTIONAL {
    ?item wdt:P783 ?hymeniumType .
    ?hymeniumType rdfs:label ?hymeniumTypeLabel .
    FILTER(LANG(?hymeniumTypeLabel) = "en")
  }

  # P785 - hymenium attachment
  OPTIONAL {
    ?item wdt:P785 ?hymeniumAttachment .
    ?hymeniumAttachment rdfs:label ?hymeniumAttachmentLabel .
    FILTER(LANG(?hymeniumAttachmentLabel) = "en")
  }

  # P786 - stipe character (ring/volva info)
  OPTIONAL {
    ?item wdt:P786 ?stipeCharacter .
    ?stipeCharacter rdfs:label ?stipeCharacterLabel .
    FILTER(LANG(?stipeCharacterLabel) = "en")
  }

  # P787 - spore print color
  OPTIONAL {
    ?item wdt:P787 ?sporePrintColor .
    ?sporePrintColor rdfs:label ?sporePrintColorLabel .
    FILTER(LANG(?sporePrintColorLabel) = "en")
  }

  # P788 - ecological type
  OPTIONAL {
    ?item wdt:P788 ?ecologicalType .
    ?ecologicalType rdfs:label ?ecologicalTypeLabel .
    FILTER(LANG(?ecologicalTypeLabel) = "en")
  }

  # P18 - Wikimedia Commons image
  OPTIONAL { ?item wdt:P18 ?image . }

  # P962 - MycoBank ID
  OPTIONAL { ?item wdt:P962 ?mycobankId . }

  # P846 - GBIF ID
  OPTIONAL { ?item wdt:P846 ?gbifId . }

  # P3151 - iNaturalist ID
  OPTIONAL { ?item wdt:P3151 ?iNaturalistId . }
}
`.trim();
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Extract the QID (e.g. "Q200646") from a full Wikidata entity URI. */
function qidFromUri(uri: string): string {
  return uri.replace('http://www.wikidata.org/entity/', '');
}

/** Safely read a binding value, returning null when absent. */
function val(binding: SparqlBinding, key: string): string | null {
  return binding[key]?.value ?? null;
}

/** Split an array into chunks of at most `size` elements. */
function chunk<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Fetch structured taxonomy and trait data from Wikidata for a list of QIDs.
 *
 * QIDs are batched into groups of up to `config.api.wikidata.batchSize` and
 * each batch is sent as a single SPARQL query.  All requests go through the
 * shared rate limiter and HTTP cache.
 *
 * @returns A Map keyed by QID (e.g. "Q200646") to WikidataResult.
 */
export async function fetchWikidataSpecies(
  qids: string[],
): Promise<Map<string, WikidataResult>> {
  const results = new Map<string, WikidataResult>();
  const batches = chunk(qids, config.api.wikidata.batchSize);

  for (const batch of batches) {
    try {
      const batchResults = await rateLimited(
        'wikidata',
        config.rateLimits.wikidata,
        () => fetchBatch(batch),
      );

      for (const [qid, result] of batchResults) {
        results.set(qid, result);
      }
    } catch (error) {
      console.warn(
        `[wikidata] Batch failed for QIDs [${batch.join(', ')}]:`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  // Ensure every requested QID has an entry (even if empty) so callers don't
  // need to guard against missing keys.
  for (const qid of qids) {
    if (!results.has(qid)) {
      results.set(qid, emptyResult(qid));
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// Internal
// ---------------------------------------------------------------------------

async function fetchBatch(
  qids: string[],
): Promise<Map<string, WikidataResult>> {
  const query = buildSparqlQuery(qids);
  const url = `${config.api.wikidata.endpoint}?query=${encodeURIComponent(query)}`;

  const raw = await fetchWithRetry(url, {
    headers: { Accept: 'application/sparql-results+json' },
    userAgent: config.api.wikidata.userAgent,
    cacheNamespace: 'wikidata',
  });

  const data: SparqlResponse = JSON.parse(raw);
  const map = new Map<string, WikidataResult>();

  for (const binding of data.results.bindings) {
    const itemUri = val(binding, 'item');
    if (!itemUri) continue;

    const qid = qidFromUri(itemUri);

    // For QIDs that appear in multiple rows (e.g. multiple images), keep the
    // first complete-looking row.
    if (map.has(qid)) continue;

    map.set(qid, {
      qid,
      scientificName: val(binding, 'taxonName'),
      commonName: val(binding, 'commonName'),
      edibility: val(binding, 'edibilityLabel'),
      capShape: val(binding, 'capShapeLabel'),
      hymeniumType: val(binding, 'hymeniumTypeLabel'),
      hymeniumAttachment: val(binding, 'hymeniumAttachmentLabel'),
      stipeCharacter: val(binding, 'stipeCharacterLabel'),
      sporePrintColor: val(binding, 'sporePrintColorLabel'),
      ecologicalType: val(binding, 'ecologicalTypeLabel'),
      image: val(binding, 'image'),
      mycobankId: val(binding, 'mycobankId'),
      gbifId: val(binding, 'gbifId'),
      iNaturalistId: val(binding, 'iNaturalistId'),
    });
  }

  return map;
}

function emptyResult(qid: string): WikidataResult {
  return {
    qid,
    scientificName: null,
    commonName: null,
    edibility: null,
    capShape: null,
    hymeniumType: null,
    hymeniumAttachment: null,
    stipeCharacter: null,
    sporePrintColor: null,
    ecologicalType: null,
    image: null,
    mycobankId: null,
    gbifId: null,
    iNaturalistId: null,
  };
}
