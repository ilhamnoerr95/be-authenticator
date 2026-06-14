/**
 * Rate-limit settings, sourced from environment variables with safe defaults.
 *
 * Read at import time (the @Throttle decorator needs them before Nest's
 * ConfigModule initializes), so `import 'dotenv/config'` runs first in main.ts.
 */
function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const throttleConfig = {
  // global default (applies to every route)
  ttl: num(process.env.THROTTLE_TTL, 60_000), // window in ms
  limit: num(process.env.THROTTLE_LIMIT, 100), // max requests per window

  // tighter limit for auth routes (login / register)
  authTtl: num(process.env.THROTTLE_AUTH_TTL, 60_000),
  authLimit: num(process.env.THROTTLE_AUTH_LIMIT, 5),
};
