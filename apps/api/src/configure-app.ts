import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { HttpExceptionsFilter } from './common/filters/http-exception.filter.js';
import { TransformInterceptor } from './common/filters/transform.interceptor.js';
import { ZodValidationPipe } from './common/pipes/zod-validation.pipe.js';

export function configureApp(app: INestApplication): void {
  app.use(cookieParser());
  app.enableCors({
    origin: [process.env.FRONTEND_URL],
    credentials: true,
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new HttpExceptionsFilter());
}
