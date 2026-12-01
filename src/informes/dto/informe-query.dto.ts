import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { EstadoCama } from '../../camas/enums/estado-cama.enum';
import { EstadoMantenimiento } from '../../mantenimiento/enums/estado-mantenimiento.enum';
import { MetodoPago } from '../../pagos/enums/metodo-pago.enum';
import { TipoPago } from '../../pagos/enums/tipo-pago.enum';

function trimIfString(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

function parseOptionalBoolean(value: unknown): unknown {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return value;
}

export class InformeDateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Fecha inicial del rango de consulta (YYYY-MM-DD)',
    example: '2026-11-01',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimIfString(value))
  @IsDateString()
  fechaInicio?: string;

  @ApiPropertyOptional({
    description: 'Fecha final del rango de consulta (YYYY-MM-DD)',
    example: '2026-12-01',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimIfString(value))
  @IsDateString()
  fechaFin?: string;
}

export class InformeOcupacionQueryDto extends InformeDateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Filtrar por identificador de habitación',
    example: 'habitacion-01',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimIfString(value))
  @IsString()
  @MaxLength(36)
  habitacionId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar camas por estado',
    enum: EstadoCama,
  })
  @IsOptional()
  @IsEnum(EstadoCama)
  estadoCama?: EstadoCama;

  @ApiPropertyOptional({
    description: 'Filtrar asignaciones por identificador de estudiante',
    example: 'est-001',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimIfString(value))
  @IsString()
  @MaxLength(36)
  estudianteId?: string;

  @ApiPropertyOptional({
    description: 'Si es true, incluye únicamente asignaciones activas (sin fecha de finalización)',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => parseOptionalBoolean(value))
  @IsBoolean()
  soloActivas?: boolean;
}

export class InformePagosQueryDto extends InformeDateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Filtrar por identificador de residente',
    example: 'res-001',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimIfString(value))
  @IsString()
  @MaxLength(36)
  residenteId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar pagos por tipo',
    enum: TipoPago,
  })
  @IsOptional()
  @IsEnum(TipoPago)
  tipo?: TipoPago;

  @ApiPropertyOptional({
    description: 'Filtrar pagos por método de pago',
    enum: MetodoPago,
  })
  @IsOptional()
  @IsEnum(MetodoPago)
  metodoPago?: MetodoPago;
}

export class InformeConvivenciaQueryDto extends InformeDateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Filtrar registros por identificador de habitación',
    example: 'habitacion-01',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimIfString(value))
  @IsString()
  @MaxLength(36)
  habitacionId?: string;

  @ApiPropertyOptional({
    description: 'Texto a buscar dentro de la descripción del reporte o incidente',
    example: 'cerradura',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimIfString(value))
  @IsString()
  @MaxLength(120)
  busqueda?: string;
}

export class InformeMantenimientoQueryDto extends InformeDateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Filtrar reportes de mantenimiento por estado',
    enum: EstadoMantenimiento,
  })
  @IsOptional()
  @IsEnum(EstadoMantenimiento)
  estado?: EstadoMantenimiento;

  @ApiPropertyOptional({
    description: 'Filtrar por identificador del reporte de daño origen',
    example: '9f4a2b1c-3d4e-5f6a-7b8c-9d0e1f2a3b4c',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimIfString(value))
  @IsString()
  @MaxLength(36)
  reporteDanoId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por coincidencia en ubicación',
    example: 'Habitación 204',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimIfString(value))
  @IsString()
  @MaxLength(120)
  ubicacion?: string;
}
