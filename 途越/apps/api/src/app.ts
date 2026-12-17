import { type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { parseCorsOrigins } from '@tuyue/config';
import { fileURLToPath } from 'node:url';
import { AppModule } from './app.module.js';
import { AdminAuthGuard } from './auth/admin-auth.guard.js';
import { storageRoot } from './cars/image-storage.js';
import { SuccessResponseInterceptor, UnifiedExceptionFilter } from './common.js';

// 种子车型图片在 apps/web/public/mock（官网由 Vite public 直接托管）；
// 后台 resolveAssetUrl 会把 /mock/... 拼到 API 主机，所以 API 也要托管该目录（issue #101）
const mockAssetsRoot = fileURLToPath(new URL('../../web/public/mock', import.meta.url));

export async function createApplication(): Promise<INestApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error'], abortOnError: false });
  app.setGlobalPrefix('api');
  app.enableCors({ origin: parseCorsOrigins(process.env.CORS_ORIGINS), credentials: true });
  app.useStaticAssets(storageRoot, { prefix: '/static/' });
  app.useStaticAssets(mockAssetsRoot, { prefix: '/mock/' });
  app.useGlobalInterceptors(new SuccessResponseInterceptor());
  app.useGlobalFilters(new UnifiedExceptionFilter());
  app.useGlobalGuards(new AdminAuthGuard());

  const openApi = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('途越汽车 Mock API').setVersion('1.0').build(),
  );
  SwaggerModule.setup('api/docs', app, openApi, { jsonDocumentUrl: '/api/openapi.json' });
  return app;
}
