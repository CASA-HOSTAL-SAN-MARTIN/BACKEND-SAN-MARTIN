import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreateElementoInventarioDto } from './create-elemento-inventario.dto';
import { TrimString } from './trim-string.transform';

export class CreateCheckInDto {
  @ApiProperty({
    description: 'Identificador del estudiante residente',
    example: 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb',
  })
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  estudianteId!: string;

  @ApiProperty({
    description: 'Identificador de la habitación asignada',
    example: 'hab-101',
  })
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  habitacionId!: string;

  @ApiProperty({
    description: 'Fecha de ingreso del estudiante (YYYY-MM-DD o ISO 8601)',
    example: '2026-11-29T10:00:00.000Z',
  })
  @IsDateString()
  fechaIngreso!: string;

  @ApiPropertyOptional({
    description: 'Observaciones generales del estado de la habitación al ingreso',
    example: 'Habitación entregada limpia y con llave principal',
  })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(500)
  observaciones?: string;

  @ApiProperty({
    description: 'Listado de elementos de la habitación con su estado inicial',
    type: [CreateElementoInventarioDto],
    minItems: 1,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateElementoInventarioDto)
  elementos!: CreateElementoInventarioDto[];
}
