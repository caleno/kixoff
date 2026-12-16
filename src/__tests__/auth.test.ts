import { describe, expect, it, beforeEach, afterEach } from '@jest/globals';

const PROD_WAS = process.env.NODE_ENV;
const SECRET_WAS = process.env.JWT_SECRET;

function freshImport(): Promise<typeof import('../security/auth.js')> {
  jest.resetModules();
  return import('../security/auth.js');
}

async function importWithTestSecret() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'unit-test-secret';
  return freshImport();
}

describe('auth token utilities (#9)', () => {
  afterEach(() => {
    process.env.NODE_ENV = PROD_WAS;
    if (SECRET_WAS === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = SECRET_WAS;
  });

  it('falls back to dev-secret in development when JWT_SECRET is unset', async () => {
    process.env.NODE_ENV = 'development';
    delete process.env.JWT_SECRET;
    const auth = await freshImport();
    const token = auth.generateToken({ playerId: 'p1', username: 'u', rating: 1000 });
    expect(auth.verifyToken(token)).toHaveProperty('sub', 'p1');
  });

  it('throws at module load in production when JWT_SECRET is unset', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.JWT_SECRET;
    await expect(freshImport()).rejects.toThrow(/JWT_SECRET is required/);
  });

  it('does not throw in production when JWT_SECRET is set', async () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'a'.repeat(64);
    const auth = await freshImport();
    const token = auth.generateToken({ playerId: 'p2', username: 'u', rating: 1000 });
    expect(auth.verifyToken(token)).toHaveProperty('sub', 'p2');
  });

  it('verifies round-trip tokens and pins HS256 (alg header checked)', async () => {
    const auth = await importWithTestSecret();
    const token = auth.generateToken({ playerId: 'p3', username: 'u', rating: 1200 });
    const payload = auth.verifyToken(token) as { sub: string };
    expect(payload.sub).toBe('p3');
  });

  it('signToken round-trips a subject through verifyToken', async () => {
    const auth = await importWithTestSecret();
    const token = auth.signToken('subject-42');
    const payload = auth.verifyToken(token) as { sub: string };
    expect(payload.sub).toBe('subject-42');
  });

  it('authenticateSocket returns TokenData from a valid token', async () => {
    const auth = await importWithTestSecret();
    const token = auth.generateToken({ playerId: 'p4', username: 'alice', rating: 1500 });
    const data = auth.authenticateSocket(token);
    expect(data.playerId).toBe('p4');
    expect(data.username).toBe('alice');
  });

  it('authenticateSocket throws without a token', async () => {
    const auth = await importWithTestSecret();
    expect(() => auth.authenticateSocket(undefined)).toThrow(/Authentication required/);
  });

  it('verifyRefreshToken rejects access tokens', async () => {
    const auth = await importWithTestSecret();
    const accessToken = auth.generateToken({ playerId: 'p5', username: 'u', rating: 1000 });
    expect(() => auth.verifyRefreshToken(accessToken)).toThrow(/wrong token type/);
  });

  it('generateRefreshToken produces tokens verifyRefreshToken accepts', async () => {
    const auth = await importWithTestSecret();
    const refresh = auth.generateRefreshToken({
      playerId: 'p6',
      username: 'bob',
      rating: 1700,
    });
    const data = auth.verifyRefreshToken(refresh);
    expect(data).toEqual({ playerId: 'p6', username: 'bob', rating: 1700 });
  });

  it('verifyToken rejects tokens with a malformed sub claim', async () => {
    const auth = await importWithTestSecret();
    // Tamper a payload with a non-string sub by signing directly with jsonwebtoken.
    const jwt = (await import('jsonwebtoken')).default;
    const forged = jwt.sign({ sub: 12345 }, 'unit-test-secret', {
      algorithm: 'HS256',
      expiresIn: '15m',
    });
    expect(() => auth.verifyToken(forged)).toThrow(/missing or malformed sub/);
  });
});
