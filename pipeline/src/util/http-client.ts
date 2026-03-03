import pRetry, { AbortError } from 'p-retry';
import { FileCache } from './cache.js';

interface FetchOptions {
  headers?: Record<string, string>;
  userAgent?: string;
  cacheTtlMs?: number;
  retries?: number;
  cacheNamespace?: string;
}

const caches = new Map<string, FileCache>();

function getCache(namespace: string, ttlMs?: number): FileCache {
  let cache = caches.get(namespace);
  if (!cache) {
    cache = new FileCache(namespace, ttlMs);
    caches.set(namespace, cache);
  }
  return cache;
}

export async function fetchWithRetry(
  url: string,
  options: FetchOptions = {},
): Promise<string> {
  const {
    headers = {},
    userAgent = 'SporadicPipeline/1.0',
    retries = 3,
    cacheNamespace,
    cacheTtlMs,
  } = options;

  if (cacheNamespace) {
    const cache = getCache(cacheNamespace, cacheTtlMs);
    const cached = cache.get<string>(url);
    if (cached !== null) return cached;
  }

  const result = await pRetry(
    async () => {
      const response = await fetch(url, {
        headers: {
          'User-Agent': userAgent,
          ...headers,
        },
      });

      if (!response.ok) {
        if (response.status === 429 || response.status >= 500) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        throw new AbortError(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response.text();
    },
    {
      retries,
      minTimeout: 1000,
      maxTimeout: 10000,
      onFailedAttempt: (error) => {
        console.warn(
          `  Retry ${error.attemptNumber}/${retries} for ${url}: ${error.message}`,
        );
      },
    },
  );

  if (cacheNamespace) {
    const cache = getCache(cacheNamespace, cacheTtlMs);
    cache.set(url, result);
  }

  return result;
}

export async function fetchJson<T = unknown>(
  url: string,
  options: FetchOptions = {},
): Promise<T> {
  const text = await fetchWithRetry(url, options);
  return JSON.parse(text) as T;
}
