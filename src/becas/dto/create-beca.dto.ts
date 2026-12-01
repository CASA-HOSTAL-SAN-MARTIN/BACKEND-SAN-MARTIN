import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateBecaDto {
  @ApiProperty({
    description: 'Identificador del residente beneficiario',
    example: 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb',
    maxLength: 36,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  residenteId!: string;

  @ApiProperty({ example: 'Beca de alojamiento', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  tipoBeca!: string;

  @ApiProperty({
    type: Number,
    example: 350000.5,
    minimum: 0,
    maximum: 9999999999.99,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  montoMensual!: number;

  @ApiProperty({ example: 'Universidad del Otún', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  entidadFinanciadora!: string;
}
