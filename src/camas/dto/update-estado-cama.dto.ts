import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { EstadoCama } from '../enums/estado-cama.enum';

export class UpdateEstadoCamaDto {
  @ApiProperty({
    description: 'Nuevo estado de la cama',
    enum: EstadoCama,
    example: EstadoCama.BLOQUEADO,
  })
  @IsEnum(EstadoCama)
  estado!: EstadoCama;
}
