import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class UpdateTicketMantenimientoDto {
  @ApiProperty({
    enum: ['pendiente', 'en_proceso', 'solucionado'],
    example: 'en_proceso',
  })
  @IsIn(['pendiente', 'en_proceso', 'solucionado'])
  estado!: 'pendiente' | 'en_proceso' | 'solucionado';
}
