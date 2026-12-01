import { ApiProperty } from '@nestjs/swagger';
import { Beca } from '../../becas/entities/beca.entity';
import { Contrato } from '../../contratos/entities/contrato.entity';
import { Pago } from '../entities/pago.entity';
import {
  EstadoPagoResidente,
  EstadoPeriodoPago,
} from '../enums/estado-pago-residente.enum';

export class EstadoPeriodoPagoDto {
  @ApiProperty({ example: '2026-11' })
  periodo!: string;

  @ApiProperty({ example: '7c3e4f5a-6b7c-8d9e-0f1a-2b3c4d5e6f7a' })
  contratoId!: string;

  @ApiProperty({ example: 350000 })
  cargoBruto!: number;

  @ApiProperty({ example: 100000 })
  descuentoBeca!: number;

  @ApiProperty({ example: 250000 })
  cargoNeto!: number;

  @ApiProperty({ example: 250000 })
  montoAplicado!: number;

  @ApiProperty({ example: 0 })
  saldoPendiente!: number;

  @ApiProperty({ enum: EstadoPeriodoPago, example: EstadoPeriodoPago.PAGADO })
  estado!: EstadoPeriodoPago;
}

export class SaldosResidenteDto {
  @ApiProperty({ example: 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb' })
  residenteId!: string;

  @ApiProperty({ example: '2026-12-01' })
  fechaCorte!: string;

  @ApiProperty({ example: 700000 })
  totalCargosBrutos!: number;

  @ApiProperty({ example: 200000 })
  totalDescuentosBeca!: number;

  @ApiProperty({ example: 500000 })
  totalObligaciones!: number;

  @ApiProperty({ example: 250000 })
  totalPagadoMensualidad!: number;

  @ApiProperty({ example: 150000 })
  totalDepositos!: number;

  @ApiProperty({ example: 400000 })
  totalPagado!: number;

  @ApiProperty({ example: 250000 })
  saldoPendiente!: number;

  @ApiProperty({ example: 0 })
  saldoEnMora!: number;

  @ApiProperty({ example: 0 })
  saldoAFavor!: number;

  @ApiProperty({ example: false })
  tieneMora!: boolean;

  @ApiProperty({ example: 0 })
  periodosEnMora!: number;

  @ApiProperty({ enum: EstadoPagoResidente, example: EstadoPagoResidente.PENDIENTE })
  estadoGeneral!: EstadoPagoResidente;
}

export class EstadoPagosResidenteDto {
  @ApiProperty({ example: 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb' })
  residenteId!: string;

  @ApiProperty({ example: '2026-12-01' })
  fechaCorte!: string;

  @ApiProperty({ enum: EstadoPagoResidente, example: EstadoPagoResidente.PENDIENTE })
  estadoGeneral!: EstadoPagoResidente;

  @ApiProperty({ example: false })
  tieneMora!: boolean;

  @ApiProperty({ example: 0 })
  periodosEnMora!: number;

  @ApiProperty({ example: 250000 })
  saldoPendiente!: number;

  @ApiProperty({ example: 0 })
  saldoEnMora!: number;

  @ApiProperty({ type: [EstadoPeriodoPagoDto] })
  periodos!: EstadoPeriodoPagoDto[];

  @ApiProperty({ type: [Pago] })
  pagosRegistrados!: Pago[];
}

export class EstadoCuentaResidenteDto {
  @ApiProperty({ example: 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb' })
  residenteId!: string;

  @ApiProperty({ example: '2026-12-01' })
  fechaCorte!: string;

  @ApiProperty({ enum: EstadoPagoResidente, example: EstadoPagoResidente.PENDIENTE })
  estadoGeneral!: EstadoPagoResidente;

  @ApiProperty({ type: SaldosResidenteDto })
  resumenSaldos!: SaldosResidenteDto;

  @ApiProperty({ type: [Contrato] })
  contratos!: Contrato[];

  @ApiProperty({ type: [Beca] })
  becas!: Beca[];

  @ApiProperty({ type: [EstadoPeriodoPagoDto] })
  periodos!: EstadoPeriodoPagoDto[];

  @ApiProperty({ type: [Pago] })
  pagosRegistrados!: Pago[];
}
