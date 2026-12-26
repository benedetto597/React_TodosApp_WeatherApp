import 'reflect-metadata';
import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Mocked } from 'vitest';
import { Todo } from './entities/todo.entity.js';
import { TodoMapper } from './mapper/todos.mapper.js';
import { TodosRepository } from './repository/todo.repository.js';
import { DEMO_SEED_TODOS, TodosService } from './todos.service.js';

describe('TodosService', () => {
  let service: TodosService;
  let repository: Mocked<TodosRepository>;
  let configValues: Record<string, string | undefined>;
  let originalEnv: NodeJS.ProcessEnv;

  const makeTodo = (overrides: Partial<Todo> = {}): Todo =>
    new Todo({
      id: '11111111-1111-4111-8111-111111111111',
      title: 'Sample task',
      description: 'Sample task description',
      completed: false,
      isSeed: false,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      ...overrides,
    });

  beforeEach(() => {
    originalEnv = { ...process.env };
    delete process.env.DEMO_MODE;
    delete process.env.DEMO_TTL_HOURS;
    delete process.env.MAX_TODOS;
    configValues = {};

    repository = {
      getAllTodos: vi.fn(),
      count: vi.fn(),
      newTodo: vi.fn(),
      seedIfEmpty: vi.fn(),
      updateTodo: vi.fn(),
      deleteById: vi.fn(),
      deleteExpired: vi.fn(),
      countSeed: vi.fn(),
      deleteOldestNonSeed: vi.fn(),
    } as unknown as Mocked<TodosRepository>;

    const configService = {
      get: vi.fn((key: string) => configValues[key]),
    } as unknown as ConfigService;

    service = new TodosService(repository, new TodoMapper(), configService);
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('lists todos without demo cleanup when DEMO_MODE is off', async () => {
    const todo = makeTodo();
    repository.getAllTodos.mockResolvedValue([todo]);

    const result = await service.getAllTodos();

    expect(repository.deleteExpired).not.toHaveBeenCalled();
    expect(repository.seedIfEmpty).not.toHaveBeenCalled();
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: todo.id,
      title: todo.title,
      description: todo.description,
      completed: todo.completed,
      createdAt: todo.createdAt,
      updatedAt: todo.updatedAt,
    });
    expect(
      (result[0] as unknown as Record<string, unknown>).isSeed,
    ).toBeUndefined();
  });

  it('expires old rows and re-seeds when no seed rows remain in DEMO_MODE', async () => {
    configValues.DEMO_MODE = 'true';
    configValues.DEMO_TTL_HOURS = '12';
    repository.deleteExpired.mockResolvedValue({ raw: [], affected: 0 });
    repository.countSeed.mockResolvedValue(0);
    repository.seedIfEmpty.mockResolvedValue(undefined);
    repository.getAllTodos.mockResolvedValue(
      DEMO_SEED_TODOS.map((seed, index) =>
        makeTodo({
          id: `00000000-0000-4000-8000-00000000000${index + 1}`,
          title: seed.title,
          description: seed.description,
          completed: seed.completed,
          isSeed: true,
        }),
      ),
    );

    const result = await service.getAllTodos();

    expect(repository.deleteExpired).toHaveBeenCalledTimes(1);
    expect(repository.seedIfEmpty).toHaveBeenCalledTimes(1);
    const inserted = repository.seedIfEmpty.mock.calls[0][0];
    expect(inserted.length).toBeGreaterThanOrEqual(4);
    expect(inserted.length).toBeLessThanOrEqual(6);
    expect(inserted.every((t) => t.isSeed === true)).toBe(true);
    expect(result).toHaveLength(DEMO_SEED_TODOS.length);
  });

  it('does not re-seed in DEMO_MODE while seed rows exist', async () => {
    configValues.DEMO_MODE = 'true';
    repository.deleteExpired.mockResolvedValue({ raw: [], affected: 0 });
    repository.countSeed.mockResolvedValue(2);
    repository.getAllTodos.mockResolvedValue([makeTodo()]);

    await service.getAllTodos();

    expect(repository.seedIfEmpty).not.toHaveBeenCalled();
  });

  it('evicts oldest non-seed rows when creating beyond MAX_TODOS in DEMO_MODE', async () => {
    configValues.DEMO_MODE = 'true';
    configValues.MAX_TODOS = '10';
    repository.count.mockResolvedValue(10);
    repository.deleteOldestNonSeed.mockResolvedValue(undefined);
    const created = makeTodo({ title: 'Newest task' });
    repository.newTodo.mockResolvedValue(created);

    const result = await service.newTodo({
      title: 'Newest task',
      description: 'Newest task description',
    });

    expect(repository.deleteOldestNonSeed).toHaveBeenCalledWith(1);
    expect(repository.newTodo).toHaveBeenCalledTimes(1);
    expect(result.title).toBe('Newest task');
  });

  it('throws NotFoundException when updating a nonexistent todo', async () => {
    repository.updateTodo.mockResolvedValue(undefined);

    await expect(
      service.updateTodo({
        id: '22222222-2222-4222-8222-222222222222',
        completed: true,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws NotFoundException when deleting a nonexistent todo', async () => {
    repository.deleteById.mockResolvedValue({ raw: [], affected: 0 });

    await expect(
      service.deleteTodo('22222222-2222-4222-8222-222222222222'),
    ).rejects.toThrow(NotFoundException);
  });

  it('deletes an existing todo without throwing', async () => {
    repository.deleteById.mockResolvedValue({ raw: [], affected: 1 });

    await expect(
      service.deleteTodo('11111111-1111-4111-8111-111111111111'),
    ).resolves.toBeUndefined();
  });
});
