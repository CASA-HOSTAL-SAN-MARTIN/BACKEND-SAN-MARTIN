import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreateEvidenciaItemDto } from './create-evidencia-item.dto';
import { TrimOptionalEmptyToUndefined } from './trim-string.transform';

export class CreateEvidenciasDto {
  @ApiPropertyOptional({
    description: 'URL de una fotografía de evidencia (cuando se envía por JSON)',
    example: 'https://storage.example.com/bucket/check-in/foto-1.jpg',
  })
  @IsOptional()
  @TrimOptionalEmptyToUndefined()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(500)
  url?: string;

  @ApiPropertyOptional({
    description: 'Descripción asociada a la fotografía o lote de fotografías',
    example: 'Estado inicial de la habitación al ingreso',
  })
  @IsOptional()
  @TrimOptionalEmptyToUndefined()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional({
    description: 'Identificador opcional del elemento del inventario asociado',
    example: 'c4a1d2e3-4b5c-6d7e-8f9a-0b1c2d3e4f5a',
  })
  @IsOptional()
  @TrimOptionalEmptyToUndefined()
  @IsUUID()
  elementoId?: string;

  @ApiPropertyOptional({
    description: 'Lista de evidencias fotográficas externas por URL',
    type: [CreateEvidenciaItemDto],
    example: [
      {
        url: 'https://storage.example.com/bucket/check-in/foto-cama.jpg',
        descripcion: 'Vista general de la cama y escritorio',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateEvidenciaItemDto)
  evidencias?: CreateEvidenciaItemDto[];
}
