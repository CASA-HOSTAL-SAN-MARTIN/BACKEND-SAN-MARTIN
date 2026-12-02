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
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  nombre!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  numeroDocumento!: string;

  @ApiProperty({ enum: ['residente', 'visitante', 'personal'] })
  @IsIn(['residente', 'visitante', 'personal'])
  rol!: string;
}

export class CreateIncidenteDto {
  @ApiProperty({ enum: ['convivencia', 'dano_bienes', 'ruido', 'visitas', 'agresion', 'otro'] })
  @IsIn(['convivencia', 'dano_bienes', 'ruido', 'visitas', 'agresion', 'otro'])
  categoria!: string;

  @ApiProperty({ enum: ['leve', 'grave', 'muy_grave'] })
  @IsIn(['leve', 'grave', 'muy_grave'])
  gravedad!: string;

  @ApiProperty()
  @IsDateString()
  fecha!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/)
  hora?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  lugar!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  descripcion!: string;

  @ApiProperty({ type: [CreateImplicadoIncidenteDto] })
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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sancion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  evidenciaNombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  reportadoPor?: string;
}
