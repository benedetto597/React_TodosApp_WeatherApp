import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeleteResult, LessThan, Repository } from 'typeorm';
import { CreateTodoDto } from '../dto/create-todo.dto';
import { UpdateTodoDto } from '../dto/update-todo.dto';
import { Todo } from '../entities/todo.entity';
import { TodoMapper } from '../mapper/todos.mapper';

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
    const existing = await this.todosRepository.findOne(todoDTO.id);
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

  deleteById(id: string): Promise<DeleteResult> {
    return this.todosRepository.delete(id);
  }

  countSeed(): Promise<number> {
    return this.todosRepository.count({ where: { isSeed: true } });
  }

  // Seed rows expire too, so visitor edits to them are reverted on re-seed.
  deleteExpired(cutoff: Date): Promise<DeleteResult> {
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
      select: ['id'],
    });
    if (oldest.length > 0) {
      await this.todosRepository.delete(oldest.map((todo) => todo.id));
    }
  }
}
