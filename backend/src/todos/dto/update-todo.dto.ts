import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateTodoDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  readonly id: string;

  @ApiPropertyOptional({ minLength: 4, maxLength: 50 })
  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(50)
  readonly title?: string;

  @ApiPropertyOptional({ minLength: 4, maxLength: 255 })
  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(255)
  readonly description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  readonly completed?: boolean;
}
