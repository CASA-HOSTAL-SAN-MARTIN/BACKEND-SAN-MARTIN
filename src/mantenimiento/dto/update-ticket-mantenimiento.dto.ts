import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class UpdateTicketMantenimientoDto {
  @ApiProperty({ enum: ['pendiente', 'en_proceso', 'solucionado'] })
  @IsIn(['pendiente', 'en_proceso', 'solucionado'])
  estado!: 'pendiente' | 'en_proceso' | 'solucionado';
}
