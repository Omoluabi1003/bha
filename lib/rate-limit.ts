import 'server-only';

// Best-effort in-memory limiter. On serverless each instance keeps its own
// counters, so this blunts bursts rather than enforcing a hard quota; a
// shared store (e.g. Upstash) is the upgrade if abuse is observed.
const buckets = new Map<string, number[]>();

export function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) { buckets.set(key, hits); return true; }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) buckets.clear();
  return false;
}

export function clientIp(req: Request): string {
  // Platform-set headers only; the first x-forwarded-for entry is spoofable.
  const value = req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || '';
  return value.split(',')[0].trim().slice(0, 64) || 'unknown';
}
