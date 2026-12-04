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

  @ApiPropertyOptional({
    description: 'Identificador o número de la habitación asignada',
    example: 'hab-101',
  })
  @IsOptional()
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  habitacionId?: string;

  @ApiPropertyOptional({ description: 'Habitación tal como la envía CheckInPage', example: '101' })
  @IsOptional()
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  habitacion?: string;

  @ApiPropertyOptional({ description: 'Identificador opcional de cama', example: 'cama-01' })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(36)
  camaId?: string;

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

  @ApiPropertyOptional({ description: 'Observaciones generales (contrato CheckInPage)', example: 'Sin novedades al momento del ingreso.' })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(500)
  observacionesGenerales?: string;

  @ApiPropertyOptional({ description: 'Firma registrada por CheckInPage', example: 'firma-jonier.png' })
  @IsOptional()
  @IsString()
  @MaxLength(2000000)
  firma?: string;

  @ApiPropertyOptional({ description: 'Responsable del registro', example: 'admin' })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(100)
  creadoPor?: string;

  @ApiPropertyOptional({
    description: 'Listado de elementos de la habitación con su estado inicial',
    type: [CreateElementoInventarioDto],
    minItems: 1,
    example: [
      {
        ambiente: 'Habitación',
        elemento: 'Cama',
        nombre: 'Cama sencilla',
        estado: 'bueno',
        cantidad: 1,
        observaciones: 'Colchón limpio, sin manchas ni rasgaduras',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateElementoInventarioDto)
  elementos!: CreateElementoInventarioDto[];

  @ApiPropertyOptional({
    description: 'Inventario inicial (contrato CheckInPage)',
    type: [CreateElementoInventarioDto],
    minItems: 1,
    example: [
      {
        ambiente: 'Habitación',
        elemento: 'Escritorio',
        nombre: 'Escritorio de estudio',
        estado: 'bueno',
        cantidad: 1,
        observaciones: 'Sin rayones visibles',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateElementoInventarioDto)
  items?: CreateElementoInventarioDto[];
}
