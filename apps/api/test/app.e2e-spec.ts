import { Test, TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { AppConfig } from '@restaurant-management/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('API (e2e)', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        restaurantSettings: {
          findUnique: async () => ({
            id: 1,
            name: 'Test Restaurant',
            address: null,
            phone: null,
            taxId: null,
            timeZone: 'Asia/Yangon',
            receiptFooter: null,
            receiptPaperWidth: 80,
            logo: null,
          }),
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('serves public configuration through the API prefix', () => {
    return request(app.getHttpServer())
      .get('/api/config')
      .expect(200)
      .expect({
        success: true,
        data: {
          restaurantName: 'Test Restaurant',
          restaurantAddress: null,
          restaurantPhone: null,
          restaurantTaxId: null,
          restaurantLogoUrl: null,
          timeZone: 'Asia/Yangon',
          receiptFooter: null,
          receiptPaperWidth: 80,
        },
      } satisfies { success: true; data: AppConfig });
  });

  it('requires a session for the current-user route', () => {
    return request(app.getHttpServer())
      .get('/api/users/me')
      .expect(401);
  });

  afterAll(async () => {
    await app?.close();
  });
});
