import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { EstadoMantenimiento } from '../enums/estado-mantenimiento.enum';

export class UpdateEstadoMantenimientoDto {
  @ApiProperty({ enum: EstadoMantenimiento, example: EstadoMantenimiento.EN_PROCESO })
  @IsEnum(EstadoMantenimiento, {
    message: 'El estado debe ser pendiente, en_proceso o solucionado',
  })
  estado!: EstadoMantenimiento;

  @ApiPropertyOptional({ example: 'Técnico asignado', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacion?: string;

  @ApiPropertyOptional({ example: 'usuario-admin-id', maxLength: 36 })
  @IsOptional()
  @IsString()
  @MaxLength(36)
  actualizadoPor?: string;
}
