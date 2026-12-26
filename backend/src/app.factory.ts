import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import express, { type Express } from 'express';
import { AppModule } from './app.module.js';

export interface CreatedApp {
  app: INestApplication;
  expressApp: Express;
}

export async function createApp(): Promise<CreatedApp> {
  const expressApp = express();
  const app = await NestFactory.create(
    AppModule,
    new ExpressAdapter(expressApp),
    { cors: true },
  );

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  if (!process.env.VERCEL) {
    try {
      const options = new DocumentBuilder()
        .setTitle('Todos API')
        .setDescription('REST API for managing tasks')
        .setVersion('1.0')
        .build();
      const document = SwaggerModule.createDocument(app, options);
      SwaggerModule.setup('api/docs', app, document);
    } catch {
      // Omit Swagger UI if static assets are unavailable in the runtime
    }
  }

  return { app, expressApp };
}
