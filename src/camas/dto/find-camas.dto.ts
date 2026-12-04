import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { EstadoCama } from '../enums/estado-cama.enum';

export class FindCamasDto {
  @ApiPropertyOptional({
    description: 'Filtrar camas por estado',
    enum: EstadoCama,
    example: EstadoCama.DISPONIBLE,
  })
  @IsOptional()
  @IsEnum(EstadoCama)
  estado?: EstadoCama;
}
