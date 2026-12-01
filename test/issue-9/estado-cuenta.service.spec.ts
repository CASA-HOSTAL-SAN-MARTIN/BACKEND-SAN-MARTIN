import { Repository } from 'typeorm';
import { Beca } from '../../src/becas/entities/beca.entity';
import { Contrato } from '../../src/contratos/entities/contrato.entity';
import { EstadoContrato } from '../../src/contratos/enums/estado-contrato.enum';
import { Pago } from '../../src/pagos/entities/pago.entity';
import {
  EstadoPagoResidente,
  EstadoPeriodoPago,
} from '../../src/pagos/enums/estado-pago-residente.enum';
import { MetodoPago } from '../../src/pagos/enums/metodo-pago.enum';
import { TipoPago } from '../../src/pagos/enums/tipo-pago.enum';
import { EstadoCuentaService } from '../../src/pagos/estado-cuenta.service';

describe('EstadoCuentaService', () => {
  let service: EstadoCuentaService;
  let pagosRepository: jest.Mocked<Pick<Repository<Pago>, 'find'>>;
  let contratosRepository: jest.Mocked<Pick<Repository<Contrato>, 'find'>>;
  let becasRepository: jest.Mocked<Pick<Repository<Beca>, 'find'>>;

  const residenteId = 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb';

  const makeContrato = (overrides: Partial<Contrato> = {}): Contrato => ({
    id: 'contrato-1',
    residenteId,
    fechaInicio: '2026-10-01',
    fechaFin: null,
    valorMensual: 400000,
    estado: EstadoContrato.ACTIVO,
    observaciones: null,
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    updatedAt: new Date('2026-10-01T00:00:00.000Z'),
    ...overrides,
  });

  const makePago = (overrides: Partial<Pago> = {}): Pago => ({
    id: 'pago-1',
    residenteId,
    tipo: TipoPago.MENSUALIDAD,
    monto: 400000,
    fechaPago: '2026-10-05',
    metodoPago: MetodoPago.TRANSFERENCIA,
    referencia: 'REF-1',
    observaciones: null,
    createdAt: new Date('2026-10-05T00:00:00.000Z'),
    updatedAt: new Date('2026-10-05T00:00:00.000Z'),
    ...overrides,
  });

  const makeBeca = (overrides: Partial<Beca> = {}): Beca => ({
    id: 'beca-1',
    residenteId,
    tipoBeca: 'Beca parcial',
    montoMensual: 150000,
    entidadFinanciadora: 'Universidad del Otún',
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    updatedAt: new Date('2026-10-01T00:00:00.000Z'),
    ...overrides,
  });

  beforeEach(() => {
    pagosRepository = { find: jest.fn().mockResolvedValue([]) };
    contratosRepository = { find: jest.fn().mockResolvedValue([]) };
    becasRepository = { find: jest.fn().mockResolvedValue([]) };

    service = new EstadoCuentaService(
      pagosRepository as unknown as Repository<Pago>,
      contratosRepository as unknown as Repository<Contrato>,
      becasRepository as unknown as Repository<Beca>,
    );
  });

  it('returns sin_obligaciones with zero balances when resident has no records', async () => {
    const saldos = await service.getSaldos(residenteId, { fechaCorte: '2026-12-01' });

    expect(saldos).toEqual({
      residenteId,
      fechaCorte: '2026-12-01',
      totalCargosBrutos: 0,
      totalDescuentosBeca: 0,
      totalObligaciones: 0,
      totalPagadoMensualidad: 0,
      totalDepositos: 0,
      totalPagado: 0,
      saldoPendiente: 0,
      saldoEnMora: 0,
      saldoAFavor: 0,
      tieneMora: false,
      periodosEnMora: 0,
      estadoGeneral: EstadoPagoResidente.SIN_OBLIGACIONES,
    });
  });

  it('calculates net obligations after scholarship and identifies overdue and pending periods', async () => {
    contratosRepository.find.mockResolvedValue([makeContrato({ fechaInicio: '2026-10-01' })]);
    becasRepository.find.mockResolvedValue([makeBeca({ montoMensual: 150000 })]);
    pagosRepository.find.mockResolvedValue([
      makePago({ id: 'pago-1', monto: 250000, fechaPago: '2026-10-05' }),
      makePago({
        id: 'dep-1',
        tipo: TipoPago.DEPOSITO,
        monto: 200000,
        fechaPago: '2026-10-01',
      }),
    ]);

    const estadoPagos = await service.getEstadoPagos(residenteId, {
      fechaCorte: '2026-12-01',
    });

    expect(estadoPagos.estadoGeneral).toBe(EstadoPagoResidente.EN_MORA);
    expect(estadoPagos.tieneMora).toBe(true);
    expect(estadoPagos.periodosEnMora).toBe(1);
    expect(estadoPagos.saldoPendiente).toBe(500000);
    expect(estadoPagos.saldoEnMora).toBe(250000);
    expect(estadoPagos.pagosRegistrados).toHaveLength(2);
    expect(estadoPagos.periodos).toEqual([
      expect.objectContaining({
        periodo: '2026-10',
        cargoBruto: 400000,
        descuentoBeca: 150000,
        cargoNeto: 250000,
        montoAplicado: 250000,
        saldoPendiente: 0,
        estado: EstadoPeriodoPago.PAGADO,
      }),
      expect.objectContaining({
        periodo: '2026-11',
        cargoNeto: 250000,
        montoAplicado: 0,
        saldoPendiente: 250000,
        estado: EstadoPeriodoPago.EN_MORA,
      }),
      expect.objectContaining({
        periodo: '2026-12',
        cargoNeto: 250000,
        montoAplicado: 0,
        saldoPendiente: 250000,
        estado: EstadoPeriodoPago.PENDIENTE,
      }),
    ]);
  });

  it('marks current month as en_mora when diaVencimiento has passed and tracks partial payments', async () => {
    contratosRepository.find.mockResolvedValue([
      makeContrato({ fechaInicio: '2026-12-01', valorMensual: 350000 }),
    ]);
    pagosRepository.find.mockResolvedValue([
      makePago({ monto: 100000, fechaPago: '2026-12-03' }),
    ]);

    const beforeDue = await service.getEstadoPagos(residenteId, {
      fechaCorte: '2026-12-04',
      diaVencimiento: 5,
    });
    expect(beforeDue.estadoGeneral).toBe(EstadoPagoResidente.PENDIENTE);
    expect(beforeDue.tieneMora).toBe(false);
    expect(beforeDue.periodos[0]).toMatchObject({
      periodo: '2026-12',
      montoAplicado: 100000,
      saldoPendiente: 250000,
      estado: EstadoPeriodoPago.PARCIAL,
    });

    const afterDue = await service.getEstadoPagos(residenteId, {
      fechaCorte: '2026-12-06',
      diaVencimiento: 5,
    });
    expect(afterDue.estadoGeneral).toBe(EstadoPagoResidente.EN_MORA);
    expect(afterDue.tieneMora).toBe(true);
    expect(afterDue.saldoEnMora).toBe(250000);
    expect(afterDue.periodos[0].estado).toBe(EstadoPeriodoPago.EN_MORA);
  });

  it('reports al_dia when payments cover all obligations exactly and saldo_a_favor on overpayment', async () => {
    contratosRepository.find.mockResolvedValue([
      makeContrato({ fechaInicio: '2026-11-01', fechaFin: '2026-11-30', valorMensual: 300000 }),
    ]);
    pagosRepository.find.mockResolvedValue([
      makePago({ monto: 300000, fechaPago: '2026-11-02' }),
    ]);

    const alDia = await service.getSaldos(residenteId, { fechaCorte: '2026-12-01' });
    expect(alDia.estadoGeneral).toBe(EstadoPagoResidente.AL_DIA);
    expect(alDia.saldoPendiente).toBe(0);
    expect(alDia.saldoAFavor).toBe(0);

    pagosRepository.find.mockResolvedValue([
      makePago({ id: 'p1', monto: 300000, fechaPago: '2026-11-02' }),
      makePago({ id: 'p2', monto: 50000, fechaPago: '2026-11-10' }),
    ]);

    const aFavor = await service.getSaldos(residenteId, { fechaCorte: '2026-12-01' });
    expect(aFavor.estadoGeneral).toBe(EstadoPagoResidente.SALDO_A_FAVOR);
    expect(aFavor.saldoPendiente).toBe(0);
    expect(aFavor.saldoAFavor).toBe(50000);
  });

  it('ignores cancelled contracts and contracts without valorMensual when generating obligations', async () => {
    contratosRepository.find.mockResolvedValue([
      makeContrato({ id: 'c-cancelado', estado: EstadoContrato.CANCELADO, valorMensual: 350000 }),
      makeContrato({ id: 'c-sin-valor', estado: EstadoContrato.ACTIVO, valorMensual: null }),
    ]);

    const account = await service.getEstadoCuenta(residenteId, { fechaCorte: '2026-12-01' });

    expect(account.contratos).toHaveLength(2);
    expect(account.periodos).toEqual([]);
    expect(account.resumenSaldos.totalObligaciones).toBe(0);
    expect(account.estadoGeneral).toBe(EstadoPagoResidente.SIN_OBLIGACIONES);
  });
});
