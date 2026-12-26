import { Injectable } from '@nestjs/common';
import { CreateTodoDto } from '../dto/create-todo.dto.js';
import { TodoDto } from '../dto/todo.dto.js';
import { Todo } from '../entities/todo.entity.js';

@Injectable()
export class TodoMapper {
  createDtoToEntity(todoDTO: CreateTodoDto): Todo {
    return new Todo({
      title: todoDTO.title,
      description: todoDTO.description,
      completed: todoDTO.completed ?? false,
      isSeed: false,
    });
  }

  entityToDto(todoEntity: Todo): TodoDto {
    return new TodoDto(
      todoEntity.id,
      todoEntity.title,
      todoEntity.description,
      todoEntity.completed,
      todoEntity.createdAt,
      todoEntity.updatedAt,
    );
  }
}
