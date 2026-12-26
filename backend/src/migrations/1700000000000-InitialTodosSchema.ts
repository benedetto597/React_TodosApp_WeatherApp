import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialTodosSchema1700000000000 implements MigrationInterface {
  name = 'InitialTodosSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "todos" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "title" character varying(50) NOT NULL,
        "description" character varying(255) NOT NULL,
        "completed" boolean NOT NULL DEFAULT false,
        "isSeed" boolean NOT NULL DEFAULT false,
        "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
        "updatedAt" timestamp with time zone NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ca8cafd59ca6faaf67995344225" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(): Promise<void> {
    throw new Error(
      'Reverting InitialTodosSchema1700000000000 is not supported because it would drop existing data.',
    );
  }
}
