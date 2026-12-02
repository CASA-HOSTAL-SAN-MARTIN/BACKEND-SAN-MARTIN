import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const hasExtendedData = (dto: CreateBecaDto): boolean =>
  Boolean(
    dto.estudianteNombre?.trim()
    && dto.numeroDocumento?.trim()
    && dto.entidadOtorgante?.trim()
    && dto.fechaInicio,
  );

const hasLegacyData = (dto: CreateBecaDto): boolean =>
  Boolean(dto.residenteId?.trim() && dto.entidadFinanciadora?.trim());

export class CreateBecaDto {
  @ApiPropertyOptional({ maxLength: 180, description: 'Requerido si no se envían los datos de residente y entidad financiadora.' })
  @ValidateIf((dto: CreateBecaDto) => !hasLegacyData(dto))
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  estudianteNombre?: string;

  @ApiPropertyOptional({ maxLength: 30, description: 'Requerido si no se envían los datos de residente y entidad financiadora.' })
  @ValidateIf((dto: CreateBecaDto) => !hasLegacyData(dto))
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  numeroDocumento?: string;

  @ApiPropertyOptional({ maxLength: 36 })
  @IsOptional()
  @IsString()
  @MaxLength(36)
  estudianteId?: string;

  @ApiPropertyOptional({ maxLength: 36, description: 'Requerido junto con la entidad financiadora para el contrato anterior.' })
  @ValidateIf((dto: CreateBecaDto) => !hasExtendedData(dto))
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  residenteId?: string;

  @ApiPropertyOptional({ maxLength: 180 })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  programaAcademico?: string;

  @ApiPropertyOptional({ maxLength: 180 })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  universidad?: string;

  @ApiPropertyOptional({ maxLength: 180, description: 'Requerido si no se envían los datos del residente.' })
  @ValidateIf((dto: CreateBecaDto) => !hasLegacyData(dto))
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  entidadOtorgante?: string;

  @ApiPropertyOptional({ maxLength: 150, description: 'Requerido junto con el identificador de residente para el contrato anterior.' })
  @ValidateIf((dto: CreateBecaDto) => !hasExtendedData(dto))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  entidadFinanciadora?: string;

  @ApiProperty({ description: 'Tipo de beca o concepto de alojamiento financiado.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  tipoBeca!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  porcentajeCobertura?: number;

  @ApiProperty({ type: Number, minimum: 0, maximum: 9999999999.99 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  montoMensual!: number;

  @ApiPropertyOptional({ description: 'Requerida junto con los datos del estudiante.' })
  @ValidateIf((dto: CreateBecaDto) => !hasLegacyData(dto))
  @IsDateString()
  fechaInicio?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  fechaFin?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  observaciones?: string;
}
