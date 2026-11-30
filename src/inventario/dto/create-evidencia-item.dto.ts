import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUrl, IsUUID, MaxLength } from 'class-validator';
import { TrimString } from './trim-string.transform';

export class CreateEvidenciaItemDto {
  @ApiProperty({
    description: 'URL de la fotografía de evidencia almacenada',
    example: 'https://storage.example.com/bucket/check-in/foto-cama.jpg',
  })
  @TrimString()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(500)
  url!: string;

  @ApiPropertyOptional({
    description: 'Descripción de la fotografía de evidencia',
    example: 'Vista general de la cama y escritorio',
  })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional({
    description: 'Identificador opcional de un elemento específico del inventario',
    example: 'c4a1d2e3-4b5c-6d7e-8f9a-0b1c2d3e4f5a',
  })
  @IsOptional()
  @IsUUID()
  elementoId?: string;
}
