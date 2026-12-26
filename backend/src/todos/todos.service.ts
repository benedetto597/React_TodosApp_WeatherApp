import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateTodoDto } from './dto/create-todo.dto.js';
import { TodoDto } from './dto/todo.dto.js';
import { UpdateTodoDto } from './dto/update-todo.dto.js';
import { Todo } from './entities/todo.entity.js';
import { TodoMapper } from './mapper/todos.mapper.js';
import { TodosRepository } from './repository/todo.repository.js';

export const DEMO_SEED_TODOS: ReadonlyArray<{
  title: string;
  description: string;
  completed: boolean;
}> = [
  {
    title: 'Explore the Todos demo',
    description:
      'Add, edit, complete, or delete tasks to test the full-stack API.',
    completed: false,
  },
  {
    title: 'Review REST API endpoints',
    description:
      'Inspect GET, POST, PATCH, and DELETE routes served under /api/todos.',
    completed: true,
  },
  {
    title: 'Try inline task editing',
    description:
      'Update any task title or description and click the checkmark button to save.',
    completed: false,
  },
  {
    title: 'Test input validation rules',
    description:
      'Titles require 4 to 50 characters and descriptions require 4 to 255 characters.',
    completed: false,
  },
  {
    title: 'Check serverless architecture',
    description:
      'API requests run through a single NestJS serverless function backed by Postgres.',
    completed: true,
  },
];

@Injectable()
export class TodosService {
  constructor(
    private todosRepository: TodosRepository,
    private mapper: TodoMapper,
    private configService: ConfigService,
  ) {}

  private isDemoMode(): boolean {
    const raw =
      process.env.DEMO_MODE ?? this.configService.get<string>('DEMO_MODE');
    return raw === 'true';
  }

  private getDemoTtlHours(): number {
    const raw =
      process.env.DEMO_TTL_HOURS ??
      this.configService.get<string>('DEMO_TTL_HOURS');
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 24;
  }

  private getMaxTodos(): number {
    const raw =
      process.env.MAX_TODOS ?? this.configService.get<string>('MAX_TODOS');
    const parsed = parseInt(raw ?? '', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 50;
  }

  async getAllTodos(): Promise<TodoDto[]> {
    if (this.isDemoMode()) {
      const ttlHours = this.getDemoTtlHours();
      const cutoff = new Date(Date.now() - ttlHours * 60 * 60 * 1000);
      await this.todosRepository.deleteExpired(cutoff);

      if ((await this.todosRepository.countSeed()) === 0) {
        const maxTodos = this.getMaxTodos();
        const seeds = DEMO_SEED_TODOS.slice(0, maxTodos).map(
          (seed) =>
            new Todo({
              title: seed.title,
              description: seed.description,
              completed: seed.completed,
              isSeed: true,
            }),
        );
        if (seeds.length > 0) {
          await this.todosRepository.seedIfEmpty(seeds);
        }
      }
    }

    const todos: Todo[] = await this.todosRepository.getAllTodos();
    return todos.map((todo) => this.mapper.entityToDto(todo));
  }

  async newTodo(todoDTO: CreateTodoDto): Promise<TodoDto> {
    if (this.isDemoMode()) {
      const maxTodos = this.getMaxTodos();
      const currentCount = await this.todosRepository.count();
      if (currentCount >= maxTodos) {
        const excess = currentCount - maxTodos + 1;
        await this.todosRepository.deleteOldestNonSeed(excess);
      }
    }

    const created: Todo = await this.todosRepository.newTodo(todoDTO);
    return this.mapper.entityToDto(created);
  }

  async updateTodo(todoDTO: UpdateTodoDto): Promise<TodoDto> {
    const updated = await this.todosRepository.updateTodo(todoDTO);
    if (!updated) {
      throw new NotFoundException(`Todo with id ${todoDTO.id} not found`);
    }
    return this.mapper.entityToDto(updated);
  }

  async deleteTodo(id: string): Promise<void> {
    const result = await this.todosRepository.deleteById(id);
    if (!result.affected) {
      throw new NotFoundException(`Todo with id ${id} not found`);
    }
  }
}
