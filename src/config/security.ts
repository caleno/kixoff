// ===== Security Configuration — centralized, fail-fast =====

const IS_PROD = process.env.NODE_ENV === 'production';

/** Restrictive CORS origin(s) from env; wildcard is forbidden. */
export const CORS_ORIGINS: string[] = (() => {
  const raw = process.env.CORS_ORIGIN;
  if (!raw || raw.trim() === '') {
    if (IS_PROD) {
      throw new Error('CORS_ORIGIN is required in production');
    }
    return ['http://localhost:5173'];
  }
  return raw.split(',').map((o) => o.trim()).filter(Boolean);
})();

export { IS_PROD };
