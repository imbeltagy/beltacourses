import 'dotenv/config'; // MUST be first — the constants files read process.env on import
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { createValidationPipe } from '@repo/backend/validation';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Whose X-Forwarded-For to believe. Never `true`: clients could fake their IP.
  if (process.env.TRUST_PROXY) {
    app.set('trust proxy', process.env.TRUST_PROXY);
  }

  // The API looks up every image of a lecture text at once.
  app.useBodyParser('json', { limit: '1mb' });

  app.useGlobalPipes(createValidationPipe());

  const config = new DocumentBuilder()
    .setTitle('Courses upload service')
    .setDescription('Files of the courses platform')
    .setVersion('0.0.1')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'token' },
      'access-token',
    )
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'token' },
      'app-token',
    )
    .build();

  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );

  // Browsers call this service directly with a Bearer header (no cookies), so no
  // `credentials`. CORS_ORIGINS is comma-separated; unset means no origin allowed.
  app.enableCors({
    origin: process.env.CORS_ORIGINS?.split(',').map((o) => o.trim()) ?? false,
  });

  await app.listen(process.env.PORT ?? 3005);
}
void bootstrap();
