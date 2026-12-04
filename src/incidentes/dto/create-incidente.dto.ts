import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class CreateImplicadoIncidenteDto {
  @ApiProperty({ example: 'Jonier Rendón' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  nombre!: string;

  @ApiProperty({ example: 'Jonier', maxLength: 30 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  numeroDocumento!: string;

  @ApiProperty({ enum: ['residente', 'visitante', 'personal'], example: 'residente' })
  @IsIn(['residente', 'visitante', 'personal'])
  rol!: string;
}

export class CreateIncidenteDto {
  @ApiProperty({
    enum: ['convivencia', 'dano_bienes', 'ruido', 'visitas', 'agresion', 'otro'],
    example: 'convivencia',
  })
  @IsIn(['convivencia', 'dano_bienes', 'ruido', 'visitas', 'agresion', 'otro'])
  categoria!: string;

  @ApiProperty({
    enum: ['leve', 'grave', 'muy_grave'],
    example: 'leve',
  })
  @IsIn(['leve', 'grave', 'muy_grave'])
  gravedad!: string;

  @ApiProperty({ example: '2026-12-02' })
  @IsDateString()
  fecha!: string;

  @ApiPropertyOptional({ example: '14:30' })
  @IsOptional()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/)
  hora?: string;

  @ApiProperty({ example: 'Habitación 101', maxLength: 180 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  lugar!: string;

  @ApiProperty({
    example: 'Discusión entre residentes por el uso del área común.',
  })
  @IsString()
  @IsNotEmpty()
  descripcion!: string;

  @ApiProperty({
    type: [CreateImplicadoIncidenteDto],
    example: [
      {
        nombre: 'Jonier Rendón',
        numeroDocumento: 'Jonier',
        rol: 'residente',
      },
    ],
  })
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateImplicadoIncidenteDto)
  implicados!: CreateImplicadoIncidenteDto[];

  @ApiPropertyOptional({
    example: 'Llamado de atención por escrito.',
  })
  @IsOptional()
  @IsString()
  sancion?: string;

  @ApiPropertyOptional({
    example: 'acta-incidente-001.pdf',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  evidenciaNombre?: string;

  @ApiPropertyOptional({
    example: 'admin',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  reportadoPor?: string;
}
