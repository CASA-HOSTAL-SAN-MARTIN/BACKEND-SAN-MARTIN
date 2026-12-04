import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class ConsultaEstadoSolicitudDto {
  @ApiProperty({
    description: 'Número de radicado de la solicitud (formato SM-AAAA-XXXXXXXXXX)',
    example: 'SM-2026-C34CB6434B',
  })
  @IsString()
  @Matches(/^SM-\d{4}-[A-F0-9]{10}$/)
  @MaxLength(18)
  radicado!: string;

  @ApiProperty({
    description: 'Correo registrado en la solicitud',
    example: 'jonier@casaestudiantil.co',
  })
  @IsEmail()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  correo!: string;
}
