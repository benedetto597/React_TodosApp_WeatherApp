import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

// Un campo ausente se omite; `null` se valida y se rechaza (las columnas son NOT NULL).
const isSent = (_: unknown, value: unknown) => value !== undefined;

export class UpdateTodoDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  readonly id: string;

  @ApiPropertyOptional({ minLength: 4, maxLength: 50 })
  @ValidateIf(isSent)
  @IsString()
  @MinLength(4)
  @MaxLength(50)
  readonly title?: string;

  @ApiPropertyOptional({ minLength: 4, maxLength: 255 })
  @ValidateIf(isSent)
  @IsString()
  @MinLength(4)
  @MaxLength(255)
  readonly description?: string;

  @ApiPropertyOptional()
  @ValidateIf(isSent)
  @IsBoolean()
  readonly completed?: boolean;
}
