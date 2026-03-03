import PQueue from 'p-queue';

interface RateLimitConfig {
  concurrency: number;
  intervalMs: number;
}

const queues = new Map<string, PQueue>();

export function getRateLimiter(name: string, cfg: RateLimitConfig): PQueue {
  let queue = queues.get(name);
  if (!queue) {
    queue = new PQueue({
      concurrency: cfg.concurrency,
      interval: cfg.intervalMs,
      intervalCap: cfg.concurrency,
    });
    queues.set(name, queue);
  }
  return queue;
}

export async function rateLimited<T>(
  name: string,
  cfg: RateLimitConfig,
  fn: () => Promise<T>,
): Promise<T> {
  const queue = getRateLimiter(name, cfg);
  return queue.add(fn) as Promise<T>;
}
