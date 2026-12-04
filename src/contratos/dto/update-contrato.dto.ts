import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { EstadoContrato } from '../enums/estado-contrato.enum';

export class UpdateContratoDto {
  @ApiPropertyOptional({
    description: 'Identificador del residente',
    example: '883f61bb-3372-4c4d-bcb4-14257504b9b6',
    maxLength: 36,
  })
  @IsOptional()
  @IsString()
  @MaxLength(36)
  residenteId?: string;

  @ApiPropertyOptional({
    description: 'Fecha de inicio del contrato (YYYY-MM-DD)',
    example: '2026-12-01',
  })
  @IsOptional()
  @IsDateString()
  fechaInicio?: string;

  @ApiPropertyOptional({
    description: 'Fecha de finalización del contrato (YYYY-MM-DD)',
    example: '2027-06-30',
  })
  @IsOptional()
  @IsDateString()
  fechaFin?: string | null;

  @ApiPropertyOptional({
    description: 'Valor mensual del contrato en pesos colombianos',
    example: 350000,
    minimum: 0,
    maximum: 2147483647,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  valorMensual?: number | null;

  @ApiPropertyOptional({
    description: 'Estado del contrato',
    enum: EstadoContrato,
    example: EstadoContrato.FINALIZADO,
  })
  @IsOptional()
  @IsEnum(EstadoContrato)
  estado?: EstadoContrato;

  @ApiPropertyOptional({
    description: 'Observaciones del contrato',
    example: 'Contrato finalizado por retiro voluntario.',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string | null;
}
