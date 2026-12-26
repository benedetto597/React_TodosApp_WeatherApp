import 'reflect-metadata';
import 'pg';
import type { Request, Response } from 'express';
import { createApp } from './app.factory.js';

type RequestHandler = (req: Request, res: Response) => unknown;

let cachedHandlerPromise: Promise<RequestHandler> | null = null;

async function getHandler(): Promise<RequestHandler> {
  if (!cachedHandlerPromise) {
    cachedHandlerPromise = (async () => {
      const { app, expressApp } = await createApp();
      await app.init();
      return expressApp as unknown as RequestHandler;
    })().catch((err) => {
      cachedHandlerPromise = null;
      throw err;
    });
  }
  return cachedHandlerPromise;
}

export default async function handler(
  req: Request,
  res: Response,
): Promise<unknown> {
  const expressApp = await getHandler();
  return expressApp(req, res);
}
