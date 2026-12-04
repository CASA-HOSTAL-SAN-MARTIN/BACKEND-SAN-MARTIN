import { ApiProperty } from '@nestjs/swagger';

export class EstudianteAsignacionActivaDto {
  @ApiProperty({ example: '883f61bb-3372-4c4d-bcb4-14257504b9b6' })
  id!: string;

  @ApiProperty({ example: 'Laura Gómez' })
  nombreCompleto!: string;

  @ApiProperty({ example: '1023456789' })
  numDoc!: string;

  @ApiProperty({ example: 'Ingeniería de Sistemas' })
  programa!: string;
}

export class AsignacionVigenteDto {
  @ApiProperty({ example: '9e2d8a4b-6f4a-4e2c-9a1e-1d2b3c4d5e6f' })
  id!: string;

  @ApiProperty({ example: '2026-12-02T15:00:00.000Z' })
  fechaAsignacion!: Date;
}

export class HabitacionAsignacionActivaDto {
  @ApiProperty({ example: 'hab-101' })
  id!: string;

  @ApiProperty({ example: 101 })
  numero!: number;
}

export class CamaAsignacionActivaDto {
  @ApiProperty({ example: 'cama-101-a' })
  id!: string;

  @ApiProperty({
    description: 'Número de la cama dentro de la habitación',
    example: 1,
  })
  numero!: number;

  @ApiProperty({ type: HabitacionAsignacionActivaDto })
  habitacion!: HabitacionAsignacionActivaDto;
}

export class AsignacionActivaEstudianteDto {
  @ApiProperty({ type: EstudianteAsignacionActivaDto })
  estudiante!: EstudianteAsignacionActivaDto;

  @ApiProperty({ type: AsignacionVigenteDto })
  asignacion!: AsignacionVigenteDto;

  @ApiProperty({ type: CamaAsignacionActivaDto })
  cama!: CamaAsignacionActivaDto;
}
