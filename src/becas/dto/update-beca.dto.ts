import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class UpdateBecaDto {
  @ApiPropertyOptional({
    example: 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb',
    maxLength: 36,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  residenteId?: string;

  @ApiPropertyOptional({ example: 'Beca de alojamiento', maxLength: 100 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  tipoBeca?: string;

  @ApiPropertyOptional({
    type: Number,
    example: 350000.5,
    minimum: 0,
    maximum: 9999999999.99,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  montoMensual?: number;

  @ApiPropertyOptional({ example: 'Universidad del Otún', maxLength: 150 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  entidadFinanciadora?: string;
}
