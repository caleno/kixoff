import jwt from 'jsonwebtoken';

type JwtPayload = string | { sub?: string; [key: string]: unknown };

export interface TokenData {
  playerId: string;
  username: string;
  rating: number;
}

const SECRET = process.env.JWT_SECRET ?? 'dev-secret';
const EXPIRES_IN = '1h';
const REFRESH_EXPIRES_IN = '7d';

export function signToken(payload: string) {
  return jwt.sign({ sub: payload }, SECRET, { expiresIn: EXPIRES_IN });
}

export function verifyToken(token: string) {
  return jwt.verify(token, SECRET) as JwtPayload;
}

export function generateToken(data: TokenData): string {
  return jwt.sign({ ...data, sub: data.playerId }, SECRET, {
    expiresIn: EXPIRES_IN,
  });
}

export function generateRefreshToken(data: TokenData): string {
  return jwt.sign({ ...data, sub: data.playerId, type: 'refresh' }, SECRET, {
    expiresIn: REFRESH_EXPIRES_IN,
  });
}
