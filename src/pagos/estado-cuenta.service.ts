import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Beca } from '../becas/entities/beca.entity';
import { Contrato } from '../contratos/entities/contrato.entity';
import { EstadoContrato } from '../contratos/enums/estado-contrato.enum';
import { ConsultaEstadoPagosDto } from './dto/consulta-estado-pagos.dto';
import {
  EstadoCuentaResidenteDto,
  EstadoPagosResidenteDto,
  EstadoPeriodoPagoDto,
  SaldosResidenteDto,
} from './dto/estado-cuenta-response.dto';
import { Pago } from './entities/pago.entity';
import {
  EstadoPagoResidente,
  EstadoPeriodoPago,
} from './enums/estado-pago-residente.enum';
import { TipoPago } from './enums/tipo-pago.enum';

interface RawPeriodoObligacion {
  periodo: string;
  contratoId: string;
  cargoBruto: number;
  descuentoBeca: number;
  cargoNeto: number;
  fechaFinContrato: string | null;
}

@Injectable()
export class EstadoCuentaService {
  constructor(
    @InjectRepository(Pago)
    private readonly pagosRepository: Repository<Pago>,
    @InjectRepository(Contrato)
    private readonly contratosRepository: Repository<Contrato>,
    @InjectRepository(Beca)
    private readonly becasRepository: Repository<Beca>,
  ) {}

  async getSaldos(
    residenteId: string,
    query: ConsultaEstadoPagosDto = {},
  ): Promise<SaldosResidenteDto> {
    const account = await this.getEstadoCuenta(residenteId, query);
    return account.resumenSaldos;
  }

  async getEstadoPagos(
    residenteId: string,
    query: ConsultaEstadoPagosDto = {},
  ): Promise<EstadoPagosResidenteDto> {
    const account = await this.getEstadoCuenta(residenteId, query);
    return {
      residenteId: account.residenteId,
      fechaCorte: account.fechaCorte,
      estadoGeneral: account.estadoGeneral,
      tieneMora: account.resumenSaldos.tieneMora,
      periodosEnMora: account.resumenSaldos.periodosEnMora,
      saldoPendiente: account.resumenSaldos.saldoPendiente,
      saldoEnMora: account.resumenSaldos.saldoEnMora,
      periodos: account.periodos,
      pagosRegistrados: account.pagosRegistrados,
    };
  }

  async getEstadoCuenta(
    residenteId: string,
    query: ConsultaEstadoPagosDto = {},
  ): Promise<EstadoCuentaResidenteDto> {
    const fechaCorte = this.resolveFechaCorte(query.fechaCorte);

    const [allPagos, contratos, becas] = await Promise.all([
      this.pagosRepository.find({
        where: { residenteId },
        order: { fechaPago: 'DESC', createdAt: 'DESC' },
      }),
      this.contratosRepository.find({
        where: { residenteId },
        order: { fechaInicio: 'ASC', createdAt: 'ASC' },
      }),
      this.becasRepository.find({
        where: { residenteId },
        order: { createdAt: 'ASC' },
      }),
    ]);

    const pagosFiltrados = query.fechaCorte
      ? allPagos.filter((pago) => this.toIsoDate(pago.fechaPago) <= fechaCorte)
      : allPagos;

    const totalPagadoMensualidad = this.roundCurrency(
      pagosFiltrados
        .filter((pago) => pago.tipo === TipoPago.MENSUALIDAD)
        .reduce((sum, pago) => sum + Number(pago.monto), 0),
    );
    const totalDepositos = this.roundCurrency(
      pagosFiltrados
        .filter((pago) => pago.tipo === TipoPago.DEPOSITO)
        .reduce((sum, pago) => sum + Number(pago.monto), 0),
    );
    const totalPagado = this.roundCurrency(totalPagadoMensualidad + totalDepositos);

    const descuentoMensualBeca = this.roundCurrency(
      becas.reduce((sum, beca) => sum + Number(beca.montoMensual), 0),
    );

    const obligaciones = this.buildPeriodObligations(
      contratos,
      descuentoMensualBeca,
      fechaCorte,
    );
    const periodos = this.allocatePaymentsToPeriods(
      obligaciones,
      totalPagadoMensualidad,
      fechaCorte,
      query.diaVencimiento,
    );

    const totalCargosBrutos = this.roundCurrency(
      periodos.reduce((sum, item) => sum + item.cargoBruto, 0),
    );
    const totalDescuentosBeca = this.roundCurrency(
      periodos.reduce((sum, item) => sum + item.descuentoBeca, 0),
    );
    const totalObligaciones = this.roundCurrency(
      periodos.reduce((sum, item) => sum + item.cargoNeto, 0),
    );
    const saldoPendiente = this.roundCurrency(
      Math.max(0, totalObligaciones - totalPagadoMensualidad),
    );
    const saldoAFavor = this.roundCurrency(
      Math.max(0, totalPagadoMensualidad - totalObligaciones),
    );

    const periodosMora = periodos.filter(
      (item) => item.estado === EstadoPeriodoPago.EN_MORA,
    );
    const saldoEnMora = this.roundCurrency(
      periodosMora.reduce((sum, item) => sum + item.saldoPendiente, 0),
    );
    const tieneMora = saldoEnMora > 0;
    const estadoGeneral = this.resolveEstadoGeneral({
      saldoEnMora,
      saldoPendiente,
      saldoAFavor,
      hasObligationsOrPayments: periodos.length > 0 || pagosFiltrados.length > 0,
    });

    const resumenSaldos: SaldosResidenteDto = {
      residenteId,
      fechaCorte,
      totalCargosBrutos,
      totalDescuentosBeca,
      totalObligaciones,
      totalPagadoMensualidad,
      totalDepositos,
      totalPagado,
      saldoPendiente,
      saldoEnMora,
      saldoAFavor,
      tieneMora,
      periodosEnMora: periodosMora.length,
      estadoGeneral,
    };

    return {
      residenteId,
      fechaCorte,
      estadoGeneral,
      resumenSaldos,
      contratos,
      becas,
      periodos,
      pagosRegistrados: pagosFiltrados,
    };
  }

  private buildPeriodObligations(
    contratos: Contrato[],
    descuentoMensualBeca: number,
    fechaCorte: string,
  ): RawPeriodoObligacion[] {
    const obligations: RawPeriodoObligacion[] = [];

    for (const contrato of contratos) {
      if (
        contrato.estado === EstadoContrato.CANCELADO ||
        contrato.valorMensual === null ||
        contrato.valorMensual <= 0
      ) {
        continue;
      }

      const startIso = this.toIsoDate(contrato.fechaInicio);
      const rawEndIso = contrato.fechaFin ? this.toIsoDate(contrato.fechaFin) : fechaCorte;
      const effectiveEndIso = rawEndIso < fechaCorte ? rawEndIso : fechaCorte;

      if (effectiveEndIso < startIso) {
        continue;
      }

      const periods = this.enumerateMonths(startIso, effectiveEndIso);
      const cargoBruto = this.roundCurrency(Number(contrato.valorMensual));
      const descuentoBeca = this.roundCurrency(
        Math.min(cargoBruto, Math.max(0, descuentoMensualBeca)),
      );
      const cargoNeto = this.roundCurrency(Math.max(0, cargoBruto - descuentoBeca));

      for (const periodo of periods) {
        obligations.push({
          periodo,
          contratoId: contrato.id,
          cargoBruto,
          descuentoBeca,
          cargoNeto,
          fechaFinContrato: contrato.fechaFin ? this.toIsoDate(contrato.fechaFin) : null,
        });
      }
    }

    return obligations.sort((a, b) => a.periodo.localeCompare(b.periodo));
  }

  private allocatePaymentsToPeriods(
    obligations: RawPeriodoObligacion[],
    totalPagadoMensualidad: number,
    fechaCorte: string,
    diaVencimiento?: number,
  ): EstadoPeriodoPagoDto[] {
    let availablePayment = totalPagadoMensualidad;
    const currentPeriodo = fechaCorte.slice(0, 7);
    const currentDay = Number(fechaCorte.slice(8, 10));

    return obligations.map((item) => {
      const montoAplicado = this.roundCurrency(
        Math.min(item.cargoNeto, Math.max(0, availablePayment)),
      );
      availablePayment = this.roundCurrency(Math.max(0, availablePayment - montoAplicado));
      const saldoPendiente = this.roundCurrency(Math.max(0, item.cargoNeto - montoAplicado));

      const isPastMonth = item.periodo < currentPeriodo;
      const isContractEndedBeforeCutoff =
        item.fechaFinContrato !== null && item.fechaFinContrato < fechaCorte;
      const isPastDueDay =
        diaVencimiento !== undefined &&
        item.periodo === currentPeriodo &&
        currentDay > diaVencimiento;
      const isOverdue = isPastMonth || isContractEndedBeforeCutoff || isPastDueDay;

      let estado: EstadoPeriodoPago;
      if (saldoPendiente === 0) {
        estado = EstadoPeriodoPago.PAGADO;
      } else if (isOverdue) {
        estado = EstadoPeriodoPago.EN_MORA;
      } else if (montoAplicado > 0) {
        estado = EstadoPeriodoPago.PARCIAL;
      } else {
        estado = EstadoPeriodoPago.PENDIENTE;
      }

      return {
        periodo: item.periodo,
        contratoId: item.contratoId,
        cargoBruto: item.cargoBruto,
        descuentoBeca: item.descuentoBeca,
        cargoNeto: item.cargoNeto,
        montoAplicado,
        saldoPendiente,
        estado,
      };
    });
  }

  private resolveEstadoGeneral(params: {
    saldoEnMora: number;
    saldoPendiente: number;
    saldoAFavor: number;
    hasObligationsOrPayments: boolean;
  }): EstadoPagoResidente {
    if (params.saldoEnMora > 0) {
      return EstadoPagoResidente.EN_MORA;
    }
    if (params.saldoPendiente > 0) {
      return EstadoPagoResidente.PENDIENTE;
    }
    if (params.saldoAFavor > 0) {
      return EstadoPagoResidente.SALDO_A_FAVOR;
    }
    if (!params.hasObligationsOrPayments) {
      return EstadoPagoResidente.SIN_OBLIGACIONES;
    }
    return EstadoPagoResidente.AL_DIA;
  }

  private enumerateMonths(startIso: string, endIso: string): string[] {
    const startYear = Number(startIso.slice(0, 4));
    const startMonth = Number(startIso.slice(5, 7));
    const endYear = Number(endIso.slice(0, 4));
    const endMonth = Number(endIso.slice(5, 7));

    const months: string[] = [];
    let year = startYear;
    let month = startMonth;

    while (year < endYear || (year === endYear && month <= endMonth)) {
      months.push(`${year}-${String(month).padStart(2, '0')}`);
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }

    return months;
  }

  private resolveFechaCorte(fechaCorte?: string): string {
    return fechaCorte ? this.toIsoDate(fechaCorte) : new Date().toISOString().slice(0, 10);
  }

  private toIsoDate(value: string | Date): string {
    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }
    return value.slice(0, 10);
  }

  private roundCurrency(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
