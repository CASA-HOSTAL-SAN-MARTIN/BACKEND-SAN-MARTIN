import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreateElementoInventarioDto } from './create-elemento-inventario.dto';
import { TrimString } from './trim-string.transform';

export class CreateCheckOutDto {
  @ApiProperty({ description: 'Identificador del check-in asociado', example: '9e2d8a4b-6f4a-4e2c-9a1e-1d2b3c4d5e6f' })
  @IsUUID()
  checkInId!: string;

  @ApiProperty({ description: 'Fecha de salida', example: '2026-12-01T15:00:00.000Z' })
  @IsDateString()
  fechaSalida!: string;

  @ApiPropertyOptional({ description: 'Observaciones generales de salida', example: 'Habitación entregada en buen estado.' })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(500)
  observaciones?: string;

  @ApiPropertyOptional({ description: 'Firma de salida', example: 'firma-salida-jonier.png' })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(120)
  firmaSalida?: string;

  @ApiProperty({
    type: [CreateElementoInventarioDto],
    minItems: 1,
    example: [
      {
        ambiente: 'Habitación',
        elemento: 'Cama',
        nombre: 'Cama sencilla',
        estado: 'bueno',
        cantidad: 1,
        observaciones: 'Sin novedades al momento de la salida',
      },
    ],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateElementoInventarioDto)
  elementos!: CreateElementoInventarioDto[];
}
