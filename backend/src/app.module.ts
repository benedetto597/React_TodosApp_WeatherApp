import 'pg';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { migrations } from './migrations/index.js';
import { runPendingMigrationsWithLock } from './migrations/run-migrations.js';
import { Todo } from './todos/entities/todo.entity.js';
import { TodosModule } from './todos/todos.module.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function resolveDatabaseSsl(
  databaseUrl?: string,
): boolean | { rejectUnauthorized: boolean } {
  if (!databaseUrl) {
    return false;
  }
  try {
    const parsed = new URL(databaseUrl);
    const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return false;
    }
    if (parsed.searchParams.get('sslmode') === 'disable') {
      return false;
    }
    return { rejectUnauthorized: true };
  } catch {
    return false;
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [resolve(__dirname, '..', '.env'), '.env'],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl =
          process.env.DATABASE_URL ?? configService.get<string>('DATABASE_URL');
        const dbSync =
          process.env.DB_SYNC ?? configService.get<string>('DB_SYNC');
        const dbMigrate =
          process.env.DB_MIGRATE ?? configService.get<string>('DB_MIGRATE');

        return {
          type: 'postgres',
          url: databaseUrl,
          ssl: resolveDatabaseSsl(databaseUrl),
          entities: [Todo],
          // gen_random_uuid() es nativo desde Postgres 13: no se instala ninguna extensión.
          uuidExtension: 'pgcrypto',
          installExtensions: false,
          migrations,
          migrationsRun: dbMigrate !== 'false',
          autoLoadEntities: true,
          synchronize: dbSync === 'true',
          extra: { max: 3 },
          retryAttempts: 2,
          retryDelay: 1000,
        };
      },
      dataSourceFactory: async (options) => {
        if (!options) {
          throw new Error('TypeORM DataSource options are required');
        }
        const shouldMigrate = options.migrationsRun !== false;
        const dataSource = new DataSource({
          ...options,
          migrationsRun: false,
        });
        await dataSource.initialize();
        if (shouldMigrate) {
          try {
            await runPendingMigrationsWithLock(dataSource);
          } catch (err) {
            await dataSource.destroy();
            throw err;
          }
        }
        return dataSource;
      },
    }),
    TodosModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
