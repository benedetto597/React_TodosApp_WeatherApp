import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateTodoDto {
  @ApiProperty({ minLength: 4, maxLength: 50 })
  @IsString()
  @MinLength(4)
  @MaxLength(50)
  readonly title: string;

  @ApiProperty({ minLength: 4, maxLength: 255 })
  @IsString()
  @MinLength(4)
  @MaxLength(255)
  readonly description: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  readonly completed?: boolean;
}
