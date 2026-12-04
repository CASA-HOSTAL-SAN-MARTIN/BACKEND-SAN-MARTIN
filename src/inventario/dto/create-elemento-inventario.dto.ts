import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { TrimString } from './trim-string.transform';

export class CreateElementoInventarioDto {
  @ApiPropertyOptional({ description: 'Nombre del ambiente', example: 'Habitación' })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(120)
  ambiente?: string;

  @ApiPropertyOptional({ description: 'Nombre del elemento (contrato CheckInPage)', example: 'Cama' })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(120)
  elemento?: string;

  @ApiPropertyOptional({
    description: 'Nombre o descripción del elemento de la habitación',
    example: 'Cama sencilla',
  })
  @IsOptional()
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre?: string;

  @ApiProperty({
    description: 'Estado inicial del elemento al momento del check-in (ej. bueno, regular, malo)',
    example: 'bueno',
  })
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  estado!: string;

  @ApiPropertyOptional({
    description: 'Cantidad del elemento en la habitación',
    example: 1,
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  cantidad?: number;

  @ApiPropertyOptional({
    description: 'Observaciones específicas sobre la condición inicial del elemento',
    example: 'Colchón limpio, sin manchas ni rasgaduras',
  })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(500)
  observaciones?: string;

  @ApiPropertyOptional({ description: 'Observación del elemento (contrato CheckInPage)', example: 'Elemento en buen estado.' })
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(500)
  observacion?: string;
}
