// Utilidades de las pruebas e2e. Borran tablas, así que solo aceptan una base local.
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

export function useTestDatabase(): void {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL is required (local throwaway database)');
  }
  if (!LOCAL_HOSTS.includes(new URL(url).hostname)) {
    throw new Error('Refusing to run destructive tests on a remote database');
  }
  process.env.DATABASE_URL = url;
  process.env.DB_SYNC = '';
  process.env.DEMO_MODE = 'false';
  process.env.MAX_TODOS = '50';
  process.env.DEMO_TTL_HOURS = '24';
}

export async function sql<T = any>(query: string): Promise<T[]> {
  const pg: any = await import('pg');
  const Client = pg.Client ?? pg.default.Client;
  const client = new Client({ connectionString: process.env.TEST_DATABASE_URL });
  await client.connect();
  try {
    const result = await client.query(query);
    return result.rows;
  } finally {
    await client.end();
  }
}

export async function resetSchema(): Promise<void> {
  await sql('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
}

export async function bootApp(): Promise<any> {
  const { createApp } = await import('../src/app.factory');
  const { app } = await createApp();
  await app.init();
  return app;
}

export async function httpClient(app: any): Promise<() => any> {
  const mod: any = await import('supertest');
  const request = mod.default ?? mod;
  return () => request(app.getHttpServer());
}
