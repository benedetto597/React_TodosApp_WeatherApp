import 'reflect-metadata';
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { resolveDatabaseSsl } from './app.module.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });

    it('should return health ok', () => {
      expect(appController.getHealth()).toEqual({ status: 'ok' });
    });
  });

  describe('resolveDatabaseSsl', () => {
    it('disables SSL for localhost and 127.0.0.1', () => {
      expect(
        resolveDatabaseSsl('postgresql://user:pass@localhost:5432/todos'),
      ).toBe(false);
      expect(
        resolveDatabaseSsl('postgresql://user:pass@127.0.0.1:5432/todos'),
      ).toBe(false);
    });

    it('enables strict SSL for remote hosts', () => {
      expect(
        resolveDatabaseSsl(
          'postgresql://user:pass@ep-demo.us-east-2.aws.neon.tech/neondb?sslmode=require',
        ),
      ).toEqual({ rejectUnauthorized: true });
    });
  });
});
