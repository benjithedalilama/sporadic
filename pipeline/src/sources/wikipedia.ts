import wtf from 'wtf_wikipedia';
import { config } from '../config.js';
import { fetchWithRetry } from '../util/http-client.js';
import { rateLimited } from '../util/rate-limiter.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface WikipediaResult {
  title: string;
  description: string | null;
  habitat: string | null;
  edibility: string | null;
  similarSpecies: string | null;
  toxicity: string | null;
}

interface MediaWikiParseResponse {
  parse?: {
    title: string;
    wikitext?: {
      '*': string;
    };
  };
  error?: {
    code: string;
    info: string;
  };
}

// ---------------------------------------------------------------------------
// Section name mappings
//
// Wikipedia articles are inconsistent in how they name sections, so we map
// multiple possible headings to each data field.
// ---------------------------------------------------------------------------

const DESCRIPTION_SECTIONS = [
  'description',
  'characteristics',
  'morphology',
  'appearance',
  'physical description',
  'macroscopic features',
  'cap',
  'fruiting body',
];

const HABITAT_SECTIONS = [
  'habitat',
  'ecology',
  'distribution',
  'habitat and ecology',
  'distribution and habitat',
  'habitat and distribution',
  'range and habitat',
  'ecology and habitat',
];

const EDIBILITY_SECTIONS = [
  'edibility',
  'edibility and uses',
  'uses',
  'culinary',
  'culinary uses',
  'food use',
];

const SIMILAR_SPECIES_SECTIONS = [
  'similar species',
  'lookalikes',
  'look-alikes',
  'look alikes',
  'confusion species',
];

const TOXICITY_SECTIONS = [
  'toxicity',
  'poisoning',
  'toxicology',
  'toxins',
  'poisonous properties',
  'poison',
  'safety',
];

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Fetch and parse a Wikipedia article for a given scientific (or common) name.
 *
 * Returns `null` when the article does not exist or cannot be parsed.
 *
 * The request is rate-limited via the 'wikipedia' queue and responses are
 * cached via the shared HTTP cache layer.
 */
export async function fetchWikipediaArticle(
  scientificName: string,
): Promise<WikipediaResult | null> {
  return rateLimited(
    'wikipedia',
    config.rateLimits.wikipedia,
    () => fetchArticleInternal(scientificName),
  );
}

// ---------------------------------------------------------------------------
// Internal
// ---------------------------------------------------------------------------

async function fetchArticleInternal(
  pageName: string,
): Promise<WikipediaResult | null> {
  const params = new URLSearchParams({
    action: 'parse',
    page: pageName,
    prop: 'wikitext',
    format: 'json',
    redirects: '1', // follow redirects automatically
  });

  const url = `${config.api.wikipedia.endpoint}?${params.toString()}`;

  let raw: string;
  try {
    raw = await fetchWithRetry(url, {
      userAgent: config.api.wikipedia.userAgent,
      cacheNamespace: 'wikipedia',
    });
  } catch (error) {
    console.warn(
      `[wikipedia] Failed to fetch article for "${pageName}":`,
      error instanceof Error ? error.message : error,
    );
    return null;
  }

  let response: MediaWikiParseResponse;
  try {
    response = JSON.parse(raw);
  } catch {
    console.warn(`[wikipedia] Invalid JSON for "${pageName}"`);
    return null;
  }

  // Handle missing articles
  if (response.error) {
    if (response.error.code === 'missingtitle') {
      console.warn(`[wikipedia] Article not found: "${pageName}"`);
    } else {
      console.warn(
        `[wikipedia] API error for "${pageName}": ${response.error.info}`,
      );
    }
    return null;
  }

  const wikitext = response.parse?.wikitext?.['*'];
  if (!wikitext) {
    console.warn(`[wikipedia] No wikitext returned for "${pageName}"`);
    return null;
  }

  // Parse wikitext into a structured document with wtf_wikipedia
  const doc = wtf(wikitext);
  const title = response.parse?.title ?? pageName;

  return {
    title,
    description: extractSections(doc, DESCRIPTION_SECTIONS),
    habitat: extractSections(doc, HABITAT_SECTIONS),
    edibility: extractSections(doc, EDIBILITY_SECTIONS),
    similarSpecies: extractSections(doc, SIMILAR_SPECIES_SECTIONS),
    toxicity: extractSections(doc, TOXICITY_SECTIONS),
  };
}

/**
 * Search for matching sections in a wtf_wikipedia document and concatenate
 * their plain-text content.  Returns `null` when no matching sections exist.
 */
function extractSections(
  doc: ReturnType<typeof wtf>,
  headings: string[],
): string | null {
  const parts: string[] = [];

  for (const section of doc.sections()) {
    const sectionTitle = section.title()?.toLowerCase().trim() ?? '';
    if (headings.includes(sectionTitle)) {
      const text = section.text({})?.trim();
      if (text) {
        parts.push(text);
      }
    }
  }

  return parts.length > 0 ? parts.join('\n\n') : null;
}
