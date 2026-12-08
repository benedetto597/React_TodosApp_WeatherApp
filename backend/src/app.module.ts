import 'pg';
import * as path from 'path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { Todo } from './todos/entities/todo.entity';
import { TodosModule } from './todos/todos.module';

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
      envFilePath: [path.resolve(__dirname, '..', '.env'), '.env'],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl =
          process.env.DATABASE_URL ?? configService.get<string>('DATABASE_URL');
        const dbSync =
          process.env.DB_SYNC ?? configService.get<string>('DB_SYNC');

        return {
          type: 'postgres',
          url: databaseUrl,
          ssl: resolveDatabaseSsl(databaseUrl),
          entities: [Todo],
          autoLoadEntities: true,
          synchronize: dbSync !== 'false',
          extra: { max: 3 },
          retryAttempts: 2,
          retryDelay: 1000,
        };
      },
    }),
    TodosModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
