import { ApiProperty } from '@nestjs/swagger';

export class TodoDto {
  @ApiProperty({ format: 'uuid' })
  readonly id: string;

  @ApiProperty({ minLength: 4, maxLength: 50 })
  readonly title: string;

  @ApiProperty({ minLength: 4, maxLength: 255 })
  readonly description: string;

  @ApiProperty()
  readonly completed: boolean;

  @ApiProperty()
  readonly createdAt: Date;

  @ApiProperty()
  readonly updatedAt: Date;

  constructor(
    id: string,
    title: string,
    description: string,
    completed: boolean,
    createdAt: Date,
    updatedAt: Date,
  ) {
    this.id = id;
    this.title = title;
    this.description = description;
    this.completed = completed;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }
}
