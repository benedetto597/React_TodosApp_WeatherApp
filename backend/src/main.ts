import 'reflect-metadata';
import { createApp } from './app.factory.js';

async function bootstrap() {
  const { app } = await createApp();
  const port = process.env.PORT || 3000;
  await app.listen(port);
}

bootstrap();
