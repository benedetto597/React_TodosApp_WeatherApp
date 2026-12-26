// Fija el comportamiento HTTP de la API. Se escribió contra NestJS 8 + TypeORM 0.2
// y debe seguir pasando sin cambios después de actualizar.
import {
  bootApp,
  httpClient,
  resetSchema,
  sql,
  useTestDatabase,
} from './helpers';

useTestDatabase();

const UNKNOWN_ID = '22222222-2222-4222-8222-222222222222';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const SEED_TITLES = [
  'Check serverless architecture',
  'Explore the Todos demo',
  'Review REST API endpoints',
  'Test input validation rules',
  'Try inline task editing',
];
const valid = { title: 'Buy milk', description: 'Two litres, whole' };

describe('API de Todos', () => {
  let app: any;
  let api: () => any;

  const create = async (body: Record<string, unknown> = valid) =>
    (await api().post('/api/todos').send(body).expect(201)).body;
  const list = async () => (await api().get('/api/todos').expect(200)).body;
  const titles = async () => (await list()).map((t: any) => t.title).sort();

  beforeAll(async () => {
    await resetSchema();
    app = await bootApp();
    api = await httpClient(app);
  }, 60000);

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    process.env.DEMO_MODE = 'false';
    process.env.MAX_TODOS = '50';
    process.env.DEMO_TTL_HOURS = '24';
    await sql('DELETE FROM todos');
  });

  it('responde en la raíz y en health', async () => {
    const root = await api().get('/api').expect(200);
    expect(root.text).toBe('Hello World!');
    const health = await api().get('/api/health').expect(200);
    expect(health.body).toEqual({ status: 'ok' });
  });

  it('permite CORS desde cualquier origen', async () => {
    const res = await api()
      .get('/api/health')
      .set('Origin', 'https://example.com')
      .expect(200);
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('crea y lista una tarea sin exponer campos internos', async () => {
    const created = await create();
    expect(Object.keys(created).sort()).toEqual(
      ['completed', 'createdAt', 'description', 'id', 'title', 'updatedAt'],
    );
    expect(created.id).toMatch(UUID);
    expect(created.completed).toBe(false);
    expect(new Date(created.createdAt).toISOString()).toBe(created.createdAt);
    expect(await list()).toEqual([created]);
  });

  it('ignora id, fechas e isSeed enviados por el cliente', async () => {
    const created = await create({
      ...valid,
      id: UNKNOWN_ID,
      isSeed: true,
      createdAt: '2000-01-01T00:00:00.000Z',
      extra: 'x',
    });
    expect(created.id).not.toBe(UNKNOWN_ID);
    expect(created.createdAt.startsWith('2000')).toBe(false);
    const rows = await sql('SELECT "isSeed" FROM todos');
    expect(rows).toEqual([{ isSeed: false }]);
  });

  it.each([
    ['título de 4', { ...valid, title: 'a'.repeat(4) }],
    ['título de 50', { ...valid, title: 'a'.repeat(50) }],
    ['descripción de 4', { ...valid, description: 'b'.repeat(4) }],
    ['descripción de 255', { ...valid, description: 'b'.repeat(255) }],
    ['completed true', { ...valid, completed: true }],
  ])('acepta %s', async (_name, body) => {
    await create(body);
  });

  it.each([
    ['título de 3', { ...valid, title: 'abc' }],
    ['título de 51', { ...valid, title: 'a'.repeat(51) }],
    ['descripción de 3', { ...valid, description: 'abc' }],
    ['descripción de 256', { ...valid, description: 'b'.repeat(256) }],
    ['completed como texto', { ...valid, completed: 'yes' }],
    ['título numérico', { ...valid, title: 12345 }],
    ['sin título', { description: valid.description }],
    ['cuerpo vacío', {}],
  ])('rechaza %s con 400', async (_name, body) => {
    const res = await api().post('/api/todos').send(body).expect(400);
    expect(res.body.statusCode).toBe(400);
    expect(res.body.error).toBe('Bad Request');
    expect(Array.isArray(res.body.message)).toBe(true);
    expect(await list()).toEqual([]);
  });

  it('lista en orden de creación', async () => {
    await create({ ...valid, title: 'first task' });
    await create({ ...valid, title: 'second task' });
    await create({ ...valid, title: 'third task' });
    expect((await list()).map((t: any) => t.title)).toEqual([
      'first task',
      'second task',
      'third task',
    ]);
  });

  it.each(['title', 'description', 'completed'])(
    'rechaza con 400 un PATCH con %s en null y no cambia la tarea',
    async (field) => {
      const created = await create();
      const res = await api()
        .patch('/api/todos')
        .send({ id: created.id, [field]: null })
        .expect(400);
      expect(Array.isArray(res.body.message)).toBe(true);
      expect(await list()).toEqual([created]);
    },
  );

  it('actualiza solo los campos enviados', async () => {
    const created = await create();
    const res = await api()
      .patch('/api/todos')
      .send({ id: created.id, completed: true })
      .expect(200);
    expect(res.body).toMatchObject({
      id: created.id,
      title: created.title,
      description: created.description,
      completed: true,
      createdAt: created.createdAt,
    });
    expect(res.body.updatedAt >= created.updatedAt).toBe(true);
    expect(res.body.isSeed).toBeUndefined();
  });

  it('responde 404 al actualizar un id desconocido', async () => {
    await create();
    const res = await api()
      .patch('/api/todos')
      .send({ id: UNKNOWN_ID, completed: true })
      .expect(404);
    expect(res.body.message).toBe(`Todo with id ${UNKNOWN_ID} not found`);
  });

  it.each([
    ['sin id', { completed: true }],
    ['id que no es uuid', { id: '1', completed: true }],
    ['título corto', { id: UNKNOWN_ID, title: 'abc' }],
    ['descripción larga', { id: UNKNOWN_ID, description: 'b'.repeat(256) }],
  ])('rechaza actualizar: %s', async (_name, body) => {
    await create();
    await api().patch('/api/todos').send(body).expect(400);
  });

  it('borra una tarea y valida el id', async () => {
    const created = await create();
    const res = await api().delete(`/api/todos/${created.id}`).expect(200);
    expect(res.text).toBe('');
    await api().delete(`/api/todos/${created.id}`).expect(404);
    const bad = await api().delete('/api/todos/123').expect(400);
    // Nest 8 escribe dos espacios; las versiones nuevas, uno.
    expect(bad.body.message).toMatch(/^Validation failed \(uuid\s+is expected\)$/);
  });

  it('responde 404 en rutas desconocidas', async () => {
    await api().get('/api/nope').expect(404);
    await api().get('/todos').expect(404);
  });

  it('rechaza cuerpos de más de 100 kB', async () => {
    await api()
      .post('/api/todos')
      .send({ ...valid, description: 'b'.repeat(200_000) })
      .expect(413);
  });

  it('sin DEMO_MODE no borra ni siembra nada', async () => {
    await create();
    await sql(`UPDATE todos SET "createdAt" = now() - interval '30 days'`);
    expect(await list()).toHaveLength(1);
  });

  describe('modo demo', () => {
    beforeEach(() => {
      process.env.DEMO_MODE = 'true';
    });

    it('siembra 5 tareas de ejemplo una sola vez', async () => {
      const first = await list();
      expect(first.map((t: any) => t.title).sort()).toEqual(SEED_TITLES);
      expect(first.filter((t: any) => t.completed)).toHaveLength(2);
      expect(await list()).toHaveLength(5);
    });

    it('no duplica los ejemplos con visitas simultáneas', async () => {
      // Un solo servidor a la escucha, y más visitas que conexiones tiene el pool.
      const server = app.getHttpServer();
      if (!server.listening) {
        await new Promise<void>((done) => server.listen(0, done));
      }
      for (const round of ['tabla vacía', 'ejemplos vencidos']) {
        const bodies = await Promise.all(
          Array.from({ length: 25 }, async () => await list()),
        );
        expect(await sql('SELECT id FROM todos'), round).toHaveLength(5);
        for (const body of bodies) {
          expect(body, round).toHaveLength(5);
        }
        await sql(`UPDATE todos SET "createdAt" = now() - interval '25 hours'`);
      }
    });

    it('restaura los ejemplos editados cuando vencen', async () => {
      const [seed] = await list();
      await api()
        .patch('/api/todos')
        .send({ id: seed.id, title: 'Edited by visitor' })
        .expect(200);
      await sql(`UPDATE todos SET "createdAt" = now() - interval '25 hours'`);
      expect(await titles()).toEqual(SEED_TITLES);
    });

    it('respeta DEMO_TTL_HOURS', async () => {
      process.env.DEMO_TTL_HOURS = '48';
      await create();
      await sql(`UPDATE todos SET "createdAt" = now() - interval '25 hours'`);
      expect(await titles()).toContain(valid.title);
    });

    it('borra las tareas de visitantes vencidas y conserva las recientes', async () => {
      await list();
      await create({ ...valid, title: 'old visitor' });
      await sql(
        `UPDATE todos SET "createdAt" = now() - interval '25 hours' WHERE title = 'old visitor'`,
      );
      await create({ ...valid, title: 'new visitor' });
      const after = await titles();
      expect(after).toContain('new visitor');
      expect(after).not.toContain('old visitor');
    });

    it('no vuelve a sembrar mientras quede un ejemplo', async () => {
      const seeds = await list();
      for (const seed of seeds.slice(1)) {
        await api().delete(`/api/todos/${seed.id}`).expect(200);
      }
      expect(await list()).toHaveLength(1);
    });

    it('al llegar a MAX_TODOS expulsa la tarea de visitante más antigua', async () => {
      process.env.MAX_TODOS = '7';
      await list();
      await create({ ...valid, title: 'visitor one' });
      await create({ ...valid, title: 'visitor two' });
      await create({ ...valid, title: 'visitor three' });
      expect(await titles()).toEqual(
        [...SEED_TITLES, 'visitor three', 'visitor two'].sort(),
      );
    });
  });
});
