import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { EstadoSolicitud } from '../enums/estado-solicitud.enum';

export class UpdateSolicitudEstadoDto {
  @ApiProperty({
    description: 'Nuevo estado de la solicitud',
    enum: EstadoSolicitud,
    example: EstadoSolicitud.EN_REVISION,
  })
  @IsEnum(EstadoSolicitud)
  estado!: EstadoSolicitud;
}
