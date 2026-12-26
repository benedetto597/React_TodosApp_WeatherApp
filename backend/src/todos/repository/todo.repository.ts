import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeleteResult, LessThan, Repository } from 'typeorm';
import { CreateTodoDto } from '../dto/create-todo.dto.js';
import { UpdateTodoDto } from '../dto/update-todo.dto.js';
import { Todo } from '../entities/todo.entity.js';
import { TodoMapper } from '../mapper/todos.mapper.js';

@Injectable()
export class TodosRepository {
  constructor(
    @InjectRepository(Todo)
    private todosRepository: Repository<Todo>,
    private mapper: TodoMapper,
  ) {}

  getAllTodos(): Promise<Todo[]> {
    return this.todosRepository.find({
      order: { createdAt: 'ASC', id: 'ASC' },
    });
  }

  count(): Promise<number> {
    return this.todosRepository.count();
  }

  newTodo(todoDTO: CreateTodoDto): Promise<Todo> {
    const entity = this.mapper.createDtoToEntity(todoDTO);
    return this.todosRepository.save(entity);
  }

  saveMany(todos: Todo[]): Promise<Todo[]> {
    return this.todosRepository.save(todos);
  }

  async updateTodo(todoDTO: UpdateTodoDto): Promise<Todo | undefined> {
    if (!todoDTO.id) {
      return undefined;
    }
    const existing = await this.todosRepository.findOneBy({ id: todoDTO.id });
    if (!existing) {
      return undefined;
    }
    if (todoDTO.title !== undefined) {
      existing.title = todoDTO.title;
    }
    if (todoDTO.description !== undefined) {
      existing.description = todoDTO.description;
    }
    if (todoDTO.completed !== undefined) {
      existing.completed = todoDTO.completed;
    }
    return this.todosRepository.save(existing);
  }

  async deleteById(id: string): Promise<DeleteResult> {
    if (!id) {
      return { raw: [], affected: 0 };
    }
    return this.todosRepository.delete({ id });
  }

  countSeed(): Promise<number> {
    return this.todosRepository.countBy({ isSeed: true });
  }

  // Seed rows expire too, so visitor edits to them are reverted on re-seed.
  async deleteExpired(cutoff: Date): Promise<DeleteResult> {
    if (!cutoff) {
      return { raw: [], affected: 0 };
    }
    return this.todosRepository.delete({ createdAt: LessThan(cutoff) });
  }

  async deleteOldestNonSeed(limit: number): Promise<void> {
    if (limit <= 0) {
      return;
    }
    const oldest = await this.todosRepository.find({
      where: { isSeed: false },
      order: { createdAt: 'ASC', id: 'ASC' },
      take: limit,
      select: { id: true },
    });
    if (oldest.length > 0) {
      await this.todosRepository.delete(oldest.map((todo) => todo.id));
    }
  }
}
