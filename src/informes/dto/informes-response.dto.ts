import { ApiProperty } from '@nestjs/swagger';
import { AsignacionCama } from '../../asignaciones/entities/asignacion-cama.entity';
import { Beca } from '../../becas/entities/beca.entity';
import { Cama } from '../../camas/entities/cama.entity';
import { Habitacion } from '../../camas/entities/habitacion.entity';
import { Contrato } from '../../contratos/entities/contrato.entity';
import { ReporteMantenimiento } from '../../mantenimiento/entities/reporte-mantenimiento.entity';
import { Pago } from '../../pagos/entities/pago.entity';
import { ReporteDano } from '../../reportes-danos/entities/reporte-dano.entity';

export class ResumenOcupacionDto {
  @ApiProperty({ example: 24 })
  totalHabitaciones!: number;

  @ApiProperty({ example: 48 })
  totalCamas!: number;

  @ApiProperty({ example: 30 })
  camasDisponibles!: number;

  @ApiProperty({ example: 16 })
  camasOcupadas!: number;

  @ApiProperty({ example: 2 })
  camasBloqueadas!: number;

  @ApiProperty({ example: 18 })
  totalAsignaciones!: number;

  @ApiProperty({ example: 16 })
  asignacionesActivas!: number;
}

export class InformeOcupacionDto {
  @ApiProperty()
  generadoEn!: string;

  @ApiProperty()
  filtrosAplicados!: Record<string, string | boolean | undefined>;

  @ApiProperty({ type: ResumenOcupacionDto })
  resumen!: ResumenOcupacionDto;

  @ApiProperty({ type: [Habitacion] })
  habitaciones!: Habitacion[];

  @ApiProperty({ type: [Cama] })
  camas!: Cama[];

  @ApiProperty({ type: [AsignacionCama] })
  asignaciones!: AsignacionCama[];
}

export class ResumenPagosDto {
  @ApiProperty({ example: 12 })
  totalRegistrosPagos!: number;

  @ApiProperty({ example: 4200000 })
  totalRecaudado!: number;

  @ApiProperty({ example: 3500000 })
  totalMensualidades!: number;

  @ApiProperty({ example: 700000 })
  totalDepositos!: number;

  @ApiProperty({ example: 5 })
  totalContratos!: number;

  @ApiProperty({ example: 4 })
  contratosActivos!: number;

  @ApiProperty({ example: 2 })
  totalBecas!: number;

  @ApiProperty({ example: 700000 })
  montoMensualBecas!: number;
}

export class InformePagosDto {
  @ApiProperty()
  generadoEn!: string;

  @ApiProperty()
  filtrosAplicados!: Record<string, string | undefined>;

  @ApiProperty({ type: ResumenPagosDto })
  resumen!: ResumenPagosDto;

  @ApiProperty({ type: [Pago] })
  pagos!: Pago[];

  @ApiProperty({ type: [Contrato] })
  contratos!: Contrato[];

  @ApiProperty({ type: [Beca] })
  becas!: Beca[];
}

export class ResumenConvivenciaDto {
  @ApiProperty({ example: 4 })
  totalReportesDanos!: number;

  @ApiProperty({ example: 0 })
  totalIncidentes!: number;
}

export class InformeConvivenciaDto {
  @ApiProperty()
  generadoEn!: string;

  @ApiProperty()
  filtrosAplicados!: Record<string, string | undefined>;

  @ApiProperty({ type: ResumenConvivenciaDto })
  resumen!: ResumenConvivenciaDto;

  @ApiProperty({ type: [ReporteDano] })
  reportesDanos!: ReporteDano[];

  @ApiProperty({ type: [Object] })
  incidentes!: Record<string, unknown>[];
}

export class ResumenMantenimientoDto {
  @ApiProperty({ example: 6 })
  totalReportesMantenimiento!: number;

  @ApiProperty({ example: 2 })
  pendientes!: number;

  @ApiProperty({ example: 1 })
  enProceso!: number;

  @ApiProperty({ example: 3 })
  solucionados!: number;

  @ApiProperty({ example: 6 })
  totalReportesDanos!: number;
}

export class InformeMantenimientoDto {
  @ApiProperty()
  generadoEn!: string;

  @ApiProperty()
  filtrosAplicados!: Record<string, string | undefined>;

  @ApiProperty({ type: ResumenMantenimientoDto })
  resumen!: ResumenMantenimientoDto;

  @ApiProperty({ type: [ReporteMantenimiento] })
  reportesMantenimiento!: ReporteMantenimiento[];

  @ApiProperty({ type: [ReporteDano] })
  reportesDanos!: ReporteDano[];
}
