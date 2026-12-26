import { bootApp, httpClient, resetSchema, useTestDatabase } from './helpers';

useTestDatabase();

describe('AppController (e2e)', () => {
  let app: any;
  let api: () => any;

  beforeAll(async () => {
    await resetSchema();
    app = await bootApp();
    api = await httpClient(app);
  }, 60000);

  afterAll(async () => {
    await app.close();
  });

  it('/api (GET)', async () => {
    await api().get('/api').expect(200).expect('Hello World!');
  });

  it('/api/health (GET)', async () => {
    await api().get('/api/health').expect(200).expect({ status: 'ok' });
  });
});
