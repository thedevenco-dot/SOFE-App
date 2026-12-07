import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { initSentry } from './common/sentry/sentry.init';
import { validateCorsOrigins } from './config/env.schema';
import { isProductionRuntime } from './config/runtime-env';

export function configureApp(app: INestApplication): ConfigService {
  const configService = app.get(ConfigService);
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');
  const appEnv = configService.get<string>('APP_ENV', 'dev');
  const isProduction = isProductionRuntime(configService);

  // Initialize Sentry only after Nest configuration is resolved
  initSentry(configService.get<string>('SENTRY_DSN'), appEnv || nodeEnv);

  // Bounded reverse-proxy hop trust for Express req.ip (never blind `true`).
  // Defaults to 0 (direct socket IP) unless explicitly configured via TRUST_PROXY_HOPS.
  const trustProxyHops = Number(configService.get<number | string>('TRUST_PROXY_HOPS', 0));
  const httpInstance = app.getHttpAdapter()?.getInstance?.() as
    { set?: (key: string, value: unknown) => void } | undefined;
  if (httpInstance && typeof httpInstance.set === 'function') {
    const boundedHops =
      Number.isInteger(trustProxyHops) && trustProxyHops > 0 && trustProxyHops <= 5
        ? trustProxyHops
        : false;
    httpInstance.set('trust proxy', boundedHops);
  }

  // HTTP security headers via Helmet
  app.use(
    helmet({
      contentSecurityPolicy: isProduction ? undefined : false,
    }),
  );

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // Trimmed CORS origins
  const rawCorsOrigins = configService.get<string>('CORS_ORIGINS', 'http://localhost:3000');
  const trimmedOrigins = validateCorsOrigins(rawCorsOrigins);
  app.enableCors({
    origin: trimmedOrigins.length > 0 ? trimmedOrigins : false,
    credentials: true,
  });

  // Global Filter and Interceptor
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  // Swagger OpenAPI documentation is disabled in production
  if (!isProduction) {
    const config = new DocumentBuilder()
      .setTitle('SOFE API')
      .setDescription('School of Founder Education REST API — Learn · Create · Lead')
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Firebase ID Token',
        },
        'firebase-auth',
      )
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  return configService;
}
