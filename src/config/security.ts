// ===== Security Configuration — environment-driven origins & limits =====

const rawOrigins = process.env.CORS_ORIGINS ?? '';

/** Comma-separated allowed origins; defaults to localhost dev origins. */
export const CORS_ORIGINS: string[] = (
  rawOrigins.length > 0 ? rawOrigins.split(',') : ['http://localhost:5173', 'http://localhost:3000']
)
  .map((o) => o.trim())
  .filter((o) => o.length > 0);
