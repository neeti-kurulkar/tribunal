/**
 * Limits how many role requests one visitor can make in a time window, so a
 * public app can't use up the shared free-model allowance (spec section 8).
 *
 * It counts in the memory of one server instance. On Vercel several instances
 * may run at once, so this slows down misuse rather than stopping it; the
 * provider's own daily limit is the hard ceiling.
 */
export class RequestLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    readonly maxRequests: number,
    readonly windowMs: number,
    private now: () => number = Date.now
  ) {}

  /** Records a request and says whether it is allowed. A refused request is not counted. */
  allow(key: string): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
    const t = this.now();
    const recent = (this.hits.get(key) ?? []).filter((at) => t - at < this.windowMs);
    if (recent.length >= this.maxRequests) {
      this.hits.set(key, recent);
      return { allowed: false, retryAfterSeconds: Math.ceil((recent[0] + this.windowMs - t) / 1000) };
    }
    recent.push(t);
    this.hits.set(key, recent);
    if (this.hits.size > 10_000) this.forgetOld(t);
    return { allowed: true };
  }

  private forgetOld(t: number) {
    for (const [key, times] of this.hits) {
      if (times.every((at) => t - at >= this.windowMs)) this.hits.delete(key);
    }
  }
}

/** Seven roles make one run, so this allows six runs an hour per visitor. */
export const RUNS_PER_HOUR = 6;
export const ROLES_PER_RUN = 7;
