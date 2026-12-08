import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateTodoDto } from './dto/create-todo.dto';
import { TodoDto } from './dto/todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { TodosService } from './todos.service';

@ApiTags('todos')
@Controller('todos')
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Get()
  async getAllTodos(): Promise<TodoDto[]> {
    return this.todosService.getAllTodos();
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async newTodo(@Body() todo: CreateTodoDto): Promise<TodoDto> {
    return this.todosService.newTodo(todo);
  }

  @Patch()
  async updateTodo(@Body() todo: UpdateTodoDto): Promise<TodoDto> {
    return this.todosService.updateTodo(todo);
  }

  @Delete(':id')
  async deleteTodo(@Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    return this.todosService.deleteTodo(id);
  }
}
