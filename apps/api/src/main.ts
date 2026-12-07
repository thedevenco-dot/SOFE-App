import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const configService = configureApp(app);

  const port = configService.get<number>('PORT', 4000);
  await app.listen(port);
}

void bootstrap();
