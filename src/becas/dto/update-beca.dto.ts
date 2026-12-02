import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { CreateBecaDto } from './create-beca.dto';

export class UpdateBecaDto extends PartialType(CreateBecaDto, { skipNullProperties: false }) {
  @IsOptional()
  @IsIn(['pendiente', 'girada', 'conciliada'])
  estado?: 'pendiente' | 'girada' | 'conciliada';

  @IsOptional()
  @IsDateString()
  fechaGiro?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  valorGirado?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  referenciaGiro?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  bancoEntidadGiro?: string;

  @IsOptional()
  @IsString()
  observacionesGiro?: string;

  @IsOptional()
  @IsDateString()
  fechaConciliacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  referenciaExtracto?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  valorConciliado?: number;

  @IsOptional()
  @IsString()
  observacionesConciliacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  conciliadoPor?: string;
}
