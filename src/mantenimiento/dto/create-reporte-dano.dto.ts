import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateReporteDanoDto {
  @ApiProperty({ example: 'Habitación 101', maxLength: 40 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  habitacion!: string;

  @ApiProperty({
    example: 'La puerta del baño no cierra correctamente y la cerradura está suelta.',
    minLength: 10,
    maxLength: 5000,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  descripcion!: string;

  @ApiProperty({ enum: ['baja', 'media', 'alta'], example: 'media' })
  @IsIn(['baja', 'media', 'alta'])
  prioridad!: 'baja' | 'media' | 'alta';

  @ApiPropertyOptional({
    example: 'No fue posible adjuntar evidencia fotográfica.',
    maxLength: 1000,
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(1000)
  motivoSinEvidencia?: string;
}
