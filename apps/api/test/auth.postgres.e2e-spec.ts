import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { HashingProvider } from '../src/common/crypto/provider/hashing.provider.js';
import { configureApp } from '../src/configure-app.js';
import { UserRole, UserStatus } from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// E2E_DATABASE_URL points to a disposable database with migrations applied.
describe.runIf(Boolean(process.env.E2E_DATABASE_URL))(
  'Authentication with PostgreSQL',
  () => {
    const email = `auth-e2e-${randomUUID()}@example.test`;
    const password = 'auth-e2e-test-password';
    let app: INestApplication<Server>;
    let prisma: PrismaService;
    let userId: number;

    beforeAll(async () => {
      const moduleFixture = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();
      app = moduleFixture.createNestApplication();
      prisma = moduleFixture.get(PrismaService);
      const hashing = moduleFixture.get(HashingProvider);

      await prisma.restaurantSettings.upsert({
        where: { id: 1 },
        update: {},
        create: { name: 'Test Restaurant', timeZone: 'Asia/Yangon' },
      });

      const user = await prisma.user.create({
        data: {
          email,
          name: 'Authentication Test User',
          passwordHash: await hashing.hashPassword(password),
          role: UserRole.CASHIER,
          status: UserStatus.ACTIVE,
        },
      });
      userId = user.id;

      configureApp(app);
      await app.init();
    });

    afterAll(async () => {
      try {
        if (userId !== undefined) {
          await prisma.refreshToken.deleteMany({ where: { userId } });
          await prisma.user.delete({ where: { id: userId } });
        }
      } finally {
        await app?.close();
        await prisma?.$disconnect();
      }
    });

    it('signs in, rotates the stored refresh token, and revokes it on logout', async () => {
      const agent = request.agent(app.getHttpServer());
      const refreshRows = () =>
        prisma.refreshToken.findMany({
          where: { userId },
          select: { jti: true },
        });

      const login = await agent
        .post('/api/auth/login')
        .send({ email, password })
        .expect(200)
        .expect(
          'Set-Cookie',
          /refreshToken=.+; Path=\/api\/auth\/;.*HttpOnly/i,
        );
      expect(login.body.data.user).toMatchObject({ id: userId, email });
      expect(login.body.data.accessToken).toEqual(expect.any(String));
      const initialRows = await refreshRows();
      expect(initialRows).toHaveLength(1);

      await agent
        .get('/api/users/me')
        .auth(login.body.data.accessToken, { type: 'bearer' })
        .expect(200)
        .expect('Cache-Control', 'no-store');

      const refresh = await agent
        .post('/api/auth/refresh-tokens')
        .expect(200)
        .expect(
          'Set-Cookie',
          /refreshToken=.+; Path=\/api\/auth\/;.*HttpOnly/i,
        );
      expect(refresh.body.data.accessToken).toEqual(expect.any(String));
      const rotatedRows = await refreshRows();
      expect(rotatedRows).toHaveLength(1);
      expect(rotatedRows).not.toEqual(initialRows);

      await agent
        .get('/api/users/me')
        .auth(refresh.body.data.accessToken, { type: 'bearer' })
        .expect(200)
        .expect('Cache-Control', 'no-store');

      await agent
        .post('/api/auth/logout')
        .expect(200)
        .expect(
          'Set-Cookie',
          /refreshToken=; Path=\/api\/auth\/; Expires=Thu, 01 Jan 1970/i,
        );
      expect(await refreshRows()).toEqual([]);

      await agent.post('/api/auth/refresh-tokens').expect(401);
    });
  },
);
