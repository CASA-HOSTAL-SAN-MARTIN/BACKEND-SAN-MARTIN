import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateReporteDanoDto {
  @ApiProperty({
    description: 'Identificador de la habitación afectada',
    example: 'habitacion-01',
    maxLength: 36,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  habitacionId!: string;

  @ApiProperty({
    description: 'Descripción del daño o novedad',
    example: 'Daño en la cerradura de la puerta',
    maxLength: 255,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  descripcion!: string;
}
