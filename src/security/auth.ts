// ===== KIXoff Token Utilities — Sentinel: hardened JWT handling =====

import jwt, { type SignOptions, type VerifyOptions } from 'jsonwebtoken';

type JwtPayload = string | { sub?: string; [key: string]: unknown };

export interface TokenData {
  playerId: string;
  username: string;
  rating: number;
}

const IS_PROD = process.env.NODE_ENV === 'production';

// Fail fast in production: never silently fall back to a known secret.
const RAW_SECRET = process.env.JWT_SECRET;
if (!RAW_SECRET) {
  if (IS_PROD) {
    throw new Error(
      'JWT_SECRET is required in production (refuse insecure dev-secret fallback)'
    );
  }
}
const DEV_FALLBACK_SECRET = 'dev-secret'; // development/test only — blocked in prod above
const SECRET = RAW_SECRET ?? DEV_FALLBACK_SECRET;

const EXPIRES_IN = (process.env.JWT_EXPIRES_IN || '15m') as SignOptions['expiresIn'];
const REFRESH_EXPIRES_IN = (process.env.REFRESH_TOKEN_EXPIRES_IN ||
  '7d') as SignOptions['expiresIn'];
const REFRESH_SECRET_RAW = process.env.REFRESH_TOKEN_SECRET;
const REFRESH_SECRET =
  REFRESH_SECRET_RAW && REFRESH_SECRET_RAW.length > 0 ? REFRESH_SECRET_RAW : SECRET;

/** HS256 is pinned explicitly; tokens signed with any other alg are rejected. */
const SIGN_OPTS: SignOptions = { expiresIn: EXPIRES_IN, algorithm: 'HS256' };
const VERIFY_OPTS: VerifyOptions = { algorithms: ['HS256'] };

export function signToken(payload: string): string {
  return jwt.sign({ sub: payload }, SECRET, SIGN_OPTS);
}

/** Verifies signature, expiry and HS256 pinning; validates that `sub` is present. */
export function verifyToken(token: string): JwtPayload {
  const payload = jwt.verify(token, SECRET, VERIFY_OPTS) as JwtPayload;
  if (
    typeof payload === 'object' &&
    (payload.sub === undefined || typeof payload.sub !== 'string' || payload.sub.length === 0)
  ) {
    throw new Error('Invalid token: missing or malformed sub');
  }
  return payload;
}

export function generateToken(data: TokenData): string {
  return jwt.sign({ ...data, sub: data.playerId }, SECRET, SIGN_OPTS);
}

export function generateRefreshToken(data: TokenData): string {
  return jwt.sign(
    { ...data, sub: data.playerId, type: 'refresh' },
    REFRESH_SECRET,
    { ...SIGN_OPTS, expiresIn: REFRESH_EXPIRES_IN }
  );
}

/** Verifies a refresh token and rejects non-refresh tokens. */
export function verifyRefreshToken(token: string): TokenData {
  const payload = jwt.verify(token, REFRESH_SECRET, VERIFY_OPTS) as Record<string, unknown>;
  if (payload.type !== 'refresh') {
    throw new Error('Invalid refresh token: wrong token type');
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
    throw new Error('Invalid refresh token: missing sub');
  }
  return {
    playerId: payload.sub,
    username: typeof payload.username === 'string' ? payload.username : '',
    rating: typeof payload.rating === 'number' ? payload.rating : 1500,
  };
}

export function authenticateSocket(handshakeAuthToken: string | undefined): TokenData {
  if (!handshakeAuthToken) {
    throw new Error('Authentication required: no token provided');
  }
  const payload = verifyToken(handshakeAuthToken);
  if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
    throw new Error('Invalid token payload');
  }
  return {
    playerId: payload.sub,
    username: typeof payload.username === 'string' ? payload.username : '',
    rating: typeof payload.rating === 'number' ? payload.rating : 1500,
  };
}
