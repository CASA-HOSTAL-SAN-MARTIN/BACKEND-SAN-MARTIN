import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateAsignacionCamaDto {
  @ApiProperty({
    description: 'Identificador del aspirante o residente al que se asigna la cama',
    example: '883f61bb-3372-4c4d-bcb4-14257504b9b6',
    maxLength: 36,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  estudianteId!: string;

  @ApiProperty({
    description: 'Identificador de la cama a asignar',
    example: 'cama-01',
    maxLength: 36,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  camaId!: string;

  @ApiPropertyOptional({
    description: 'Fecha de asignación (ISO 8601). Si se omite, se usa la fecha actual.',
    example: '2026-12-02T15:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  fechaAsignacion?: string;
}
