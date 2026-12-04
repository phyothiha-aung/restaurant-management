import { vi } from 'vitest';

vi.stubEnv('NODE_ENV', 'test');
vi.stubEnv(
  'DATABASE_URL',
  process.env.E2E_DATABASE_URL || 'postgresql://test:test@127.0.0.1:5432/test',
);
vi.stubEnv('RESTAURANT_NAME', 'Test Restaurant');
vi.stubEnv('RESTAURANT_TIME_ZONE', 'Asia/Yangon');
vi.stubEnv('JWT_SECRET', 'e2e-test-secret');
vi.stubEnv('JWT_TOKEN_AUDIENCE', 'api-e2e');
vi.stubEnv('JWT_TOKEN_ISSUER', 'api-e2e');
vi.stubEnv('AWS_REGION', 'us-east-1');
vi.stubEnv('AWS_S3_BUCKET', 'api-e2e-test');
vi.stubEnv('AWS_ACCESS_KEY_ID', '');
vi.stubEnv('AWS_SECRET_ACCESS_KEY', '');
