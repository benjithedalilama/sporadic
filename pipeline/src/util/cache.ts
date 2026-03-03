import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from '../config.js';

interface CacheEntry {
  timestamp: number;
  data: unknown;
}

export class FileCache {
  private cacheDir: string;
  private ttlMs: number;

  constructor(namespace: string, ttlMs = config.cache.ttlMs) {
    this.cacheDir = path.join(config.paths.cache, namespace);
    this.ttlMs = ttlMs;
    fs.mkdirSync(this.cacheDir, { recursive: true });
  }

  private keyToPath(key: string): string {
    const hash = crypto.createHash('sha256').update(key).digest('hex').slice(0, 16);
    const safe = key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    return path.join(this.cacheDir, `${safe}_${hash}.json`);
  }

  get<T = unknown>(key: string): T | null {
    const filePath = this.keyToPath(key);
    if (!fs.existsSync(filePath)) return null;

    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const entry: CacheEntry = JSON.parse(raw);
      if (Date.now() - entry.timestamp > this.ttlMs) {
        fs.unlinkSync(filePath);
        return null;
      }
      return entry.data as T;
    } catch {
      return null;
    }
  }

  set(key: string, data: unknown): void {
    const filePath = this.keyToPath(key);
    const entry: CacheEntry = { timestamp: Date.now(), data };
    fs.writeFileSync(filePath, JSON.stringify(entry, null, 2), 'utf-8');
  }

  clear(): void {
    if (fs.existsSync(this.cacheDir)) {
      fs.rmSync(this.cacheDir, { recursive: true });
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }
  }
}
