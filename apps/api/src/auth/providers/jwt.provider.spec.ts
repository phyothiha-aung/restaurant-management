import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TokenType } from '../constants/auth.constant.js';
import { JwtProvider } from './jwt.provider.js';
import type { RefreshTokenProvider } from './refresh-token.provider.js';

const config = {
  secret: 'test-secret',
  audience: 'test-audience',
  issuer: 'test-issuer',
  accessTokenTtl: 3600,
  refreshTokenTtl: 7200,
  refreshTokenTtlAdmin: 7200,
};

describe('JwtProvider refresh errors', () => {
  const jwt = new JwtService();
  const rotate = vi.fn<RefreshTokenProvider['rotate']>();
  const provider = new JwtProvider(config, jwt, {
    rotate,
  } as unknown as RefreshTokenProvider);

  function signRefreshToken(expiresIn: number) {
    return jwt.signAsync(
      { sub: 1, jti: 'session', tokenType: TokenType.REFRESH_TOKEN },
      {
        secret: config.secret,
        audience: config.audience,
        issuer: config.issuer,
        expiresIn,
      },
    );
  }

  beforeEach(() => {
    rotate.mockReset();
  });

  it('rejects an expired refresh token without calling storage', async () => {
    const token = await signRefreshToken(-1);

    await expect(provider.refreshTokens(token)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(rotate).not.toHaveBeenCalled();
  });

  it('preserves infrastructure failures while rotating a valid token', async () => {
    const token = await signRefreshToken(60);
    rotate.mockRejectedValue(new Error('Database unavailable'));

    await expect(provider.refreshTokens(token)).rejects.toThrow(
      'Database unavailable',
    );
  });
});
