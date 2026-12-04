import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { CreateBecaDto } from './create-beca.dto';

export class UpdateBecaDto extends PartialType(CreateBecaDto, { skipNullProperties: false }) {
  @ApiPropertyOptional({
    description: 'Nuevo estado de la beca',
    enum: ['pendiente', 'girada', 'conciliada'],
    example: 'girada',
  })
  @IsOptional()
  @IsIn(['pendiente', 'girada', 'conciliada'])
  estado?: 'pendiente' | 'girada' | 'conciliada';

  @ApiPropertyOptional({ example: '2026-12-15' })
  @IsOptional()
  @IsDateString()
  fechaGiro?: string;

  @ApiPropertyOptional({ example: 350000, minimum: 0.01 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  valorGirado?: number;

  @ApiPropertyOptional({ example: 'TRF-2026-001234', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  referenciaGiro?: string;

  @ApiPropertyOptional({ example: 'Banco Agrario', maxLength: 180 })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  bancoEntidadGiro?: string;

  @ApiPropertyOptional({ example: 'Giro realizado correctamente.' })
  @IsOptional()
  @IsString()
  observacionesGiro?: string;

  @ApiPropertyOptional({ example: '2026-12-20' })
  @IsOptional()
  @IsDateString()
  fechaConciliacion?: string;

  @ApiPropertyOptional({ example: 'EXT-2026-009876', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  referenciaExtracto?: string;

  @ApiPropertyOptional({ example: 350000, minimum: 0.01 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  valorConciliado?: number;

  @ApiPropertyOptional({ example: 'Conciliación verificada contra extracto bancario.' })
  @IsOptional()
  @IsString()
  observacionesConciliacion?: string;

  @ApiPropertyOptional({ example: 'admin', maxLength: 150 })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  conciliadoPor?: string;
}
