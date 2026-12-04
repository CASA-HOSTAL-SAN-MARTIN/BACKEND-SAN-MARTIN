import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateAcuerdoPagoDto {
  @IsDateString()
  fechaCompromiso!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  montoCompromiso!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  registradoPor?: string;
}
