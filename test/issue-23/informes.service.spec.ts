import { BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AsignacionCama } from '../../src/asignaciones/entities/asignacion-cama.entity';
import { Beca } from '../../src/becas/entities/beca.entity';
import { Cama } from '../../src/camas/entities/cama.entity';
import { Habitacion } from '../../src/camas/entities/habitacion.entity';
import { EstadoCama } from '../../src/camas/enums/estado-cama.enum';
import { Contrato } from '../../src/contratos/entities/contrato.entity';
import { EstadoContrato } from '../../src/contratos/enums/estado-contrato.enum';
import { InformesService } from '../../src/informes/informes.service';
import { ReporteMantenimiento } from '../../src/mantenimiento/entities/reporte-mantenimiento.entity';
import { EstadoMantenimiento } from '../../src/mantenimiento/enums/estado-mantenimiento.enum';
import { Pago } from '../../src/pagos/entities/pago.entity';
import { MetodoPago } from '../../src/pagos/enums/metodo-pago.enum';
import { TipoPago } from '../../src/pagos/enums/tipo-pago.enum';
import { ReporteDano } from '../../src/reportes-danos/entities/reporte-dano.entity';

describe('InformesService', () => {
  let service: InformesService;
  let habitacionesRepo: jest.Mocked<Pick<Repository<Habitacion>, 'find'>>;
  let camasRepo: jest.Mocked<Pick<Repository<Cama>, 'find'>>;
  let asignacionesRepo: jest.Mocked<Pick<Repository<AsignacionCama>, 'find'>>;
  let pagosRepo: jest.Mocked<Pick<Repository<Pago>, 'find'>>;
  let contratosRepo: jest.Mocked<Pick<Repository<Contrato>, 'find'>>;
  let becasRepo: jest.Mocked<Pick<Repository<Beca>, 'find'>>;
  let danosRepo: jest.Mocked<Pick<Repository<ReporteDano>, 'find'>>;
  let mantenimientoRepo: jest.Mocked<Pick<Repository<ReporteMantenimiento>, 'find'>>;

  beforeEach(() => {
    habitacionesRepo = { find: jest.fn().mockResolvedValue([]) };
    camasRepo = { find: jest.fn().mockResolvedValue([]) };
    asignacionesRepo = { find: jest.fn().mockResolvedValue([]) };
    pagosRepo = { find: jest.fn().mockResolvedValue([]) };
    contratosRepo = { find: jest.fn().mockResolvedValue([]) };
    becasRepo = { find: jest.fn().mockResolvedValue([]) };
    danosRepo = { find: jest.fn().mockResolvedValue([]) };
    mantenimientoRepo = { find: jest.fn().mockResolvedValue([]) };

    service = new InformesService(
      habitacionesRepo as unknown as Repository<Habitacion>,
      camasRepo as unknown as Repository<Cama>,
      asignacionesRepo as unknown as Repository<AsignacionCama>,
      pagosRepo as unknown as Repository<Pago>,
      contratosRepo as unknown as Repository<Contrato>,
      becasRepo as unknown as Repository<Beca>,
      danosRepo as unknown as Repository<ReporteDano>,
      mantenimientoRepo as unknown as Repository<ReporteMantenimiento>,
    );
  });

  it('builds occupancy report and applies filters cleanly', async () => {
    habitacionesRepo.find.mockResolvedValue([
      { id: 'hab-1', numero: 1 },
      { id: 'hab-2', numero: 2 },
    ]);
    camasRepo.find.mockResolvedValue([
      { id: 'cama-1', habitacionId: 'hab-1', estado: EstadoCama.OCUPADO } as Cama,
      { id: 'cama-2', habitacionId: 'hab-1', estado: EstadoCama.DISPONIBLE } as Cama,
      { id: 'cama-3', habitacionId: 'hab-2', estado: EstadoCama.BLOQUEADO } as Cama,
    ]);
    asignacionesRepo.find.mockResolvedValue([
      {
        id: 'asig-1',
        estudianteId: 'est-1',
        camaId: 'cama-1',
        fechaAsignacion: new Date('2026-11-10T12:00:00.000Z'),
        fechaFinalizacion: null,
        createdAt: new Date(),
      },
      {
        id: 'asig-2',
        estudianteId: 'est-2',
        camaId: 'cama-2',
        fechaAsignacion: new Date('2026-10-05T12:00:00.000Z'),
        fechaFinalizacion: new Date('2026-10-30T12:00:00.000Z'),
        createdAt: new Date(),
      },
    ]);

    const full = await service.getInformeOcupacion();
    expect(full.resumen).toEqual({
      totalHabitaciones: 2,
      totalCamas: 3,
      camasDisponibles: 1,
      camasOcupadas: 1,
      camasBloqueadas: 1,
      totalAsignaciones: 2,
      asignacionesActivas: 1,
    });

    const filtered = await service.getInformeOcupacion({
      habitacionId: 'hab-1',
      estadoCama: EstadoCama.OCUPADO,
      soloActivas: true,
    });
    expect(filtered.habitaciones).toHaveLength(1);
    expect(filtered.camas).toHaveLength(1);
    expect(filtered.asignaciones).toHaveLength(1);
    expect(filtered.asignaciones[0].id).toBe('asig-1');
  });

  it('builds payments report with contracts, scholarships, and date/method filters', async () => {
    pagosRepo.find.mockResolvedValue([
      {
        id: 'p1',
        residenteId: 'res-1',
        tipo: TipoPago.MENSUALIDAD,
        monto: 350000,
        fechaPago: '2026-11-05',
        metodoPago: MetodoPago.TRANSFERENCIA,
        referencia: 'R1',
        observaciones: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'p2',
        residenteId: 'res-2',
        tipo: TipoPago.DEPOSITO,
        monto: 150000,
        fechaPago: '2026-11-12',
        metodoPago: MetodoPago.EFECTIVO,
        referencia: 'R2',
        observaciones: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    contratosRepo.find.mockResolvedValue([
      {
        id: 'c1',
        residenteId: 'res-1',
        fechaInicio: '2026-11-01',
        fechaFin: null,
        valorMensual: 350000,
        estado: EstadoContrato.ACTIVO,
        observaciones: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    becasRepo.find.mockResolvedValue([
      {
        id: 'b1',
        residenteId: 'res-1',
        tipoBeca: 'Alojamiento',
        montoMensual: 100000,
        entidadFinanciadora: 'Universidad del Otún',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const full = await service.getInformePagos();
    expect(full.resumen).toEqual({
      totalRegistrosPagos: 2,
      totalRecaudado: 500000,
      totalMensualidades: 350000,
      totalDepositos: 150000,
      totalContratos: 1,
      contratosActivos: 1,
      totalBecas: 1,
      montoMensualBecas: 100000,
    });

    const filtered = await service.getInformePagos({
      residenteId: 'res-1',
      tipo: TipoPago.MENSUALIDAD,
      fechaInicio: '2026-11-01',
      fechaFin: '2026-11-10',
    });
    expect(filtered.pagos).toHaveLength(1);
    expect(filtered.resumen.totalRecaudado).toBe(350000);
    expect(filtered.contratos).toHaveLength(1);
    expect(filtered.becas).toHaveLength(1);
  });

  it('builds coexistence report filtered by room, keyword, and date range', async () => {
    danosRepo.find.mockResolvedValue([
      {
        id: 'd1',
        habitacionId: 'hab-1',
        descripcion: 'Cerradura dañada por golpe',
        fechaReporte: new Date('2026-11-15T10:00:00.000Z'),
      } as ReporteDano,
      {
        id: 'd2',
        habitacionId: 'hab-2',
        descripcion: 'Fuga en grifo',
        fechaReporte: new Date('2026-11-20T10:00:00.000Z'),
      } as ReporteDano,
    ]);

    const report = await service.getInformeConvivencia({
      habitacionId: 'hab-1',
      busqueda: 'cerradura',
      fechaInicio: '2026-11-01',
      fechaFin: '2026-11-30',
    });

    expect(report.resumen).toEqual({ totalReportesDanos: 1, totalIncidentes: 0 });
    expect(report.reportesDanos).toHaveLength(1);
    expect(report.reportesDanos[0].id).toBe('d1');
    expect(report.incidentes).toEqual([]);
  });

  it('builds maintenance report with status counters and filters', async () => {
    mantenimientoRepo.find.mockResolvedValue([
      {
        id: 'm1',
        reporteDanoId: 'd1',
        descripcion: 'Reparación ducha',
        ubicacion: 'Habitación 204',
        estado: EstadoMantenimiento.PENDIENTE,
        historial: [],
        createdAt: new Date('2026-11-18T08:00:00.000Z'),
        updatedAt: new Date('2026-11-18T08:00:00.000Z'),
      },
      {
        id: 'm2',
        reporteDanoId: 'd2',
        descripcion: 'Cambio bombillo',
        ubicacion: 'Pasillo 1',
        estado: EstadoMantenimiento.SOLUCIONADO,
        historial: [],
        createdAt: new Date('2026-11-19T08:00:00.000Z'),
        updatedAt: new Date('2026-11-19T08:00:00.000Z'),
      },
    ]);
    danosRepo.find.mockResolvedValue([
      {
        id: 'd1',
        habitacionId: 'hab-204',
        descripcion: 'Ducha con fuga',
        fechaReporte: new Date('2026-11-18T07:00:00.000Z'),
      } as ReporteDano,
    ]);

    const report = await service.getInformeMantenimiento({
      estado: EstadoMantenimiento.PENDIENTE,
      ubicacion: '204',
    });

    expect(report.resumen).toEqual({
      totalReportesMantenimiento: 1,
      pendientes: 1,
      enProceso: 0,
      solucionados: 0,
      totalReportesDanos: 1,
    });
    expect(report.reportesMantenimiento[0].id).toBe('m1');
  });

  it('rejects inverted date ranges with BadRequestException', async () => {
    await expect(
      service.getInformePagos({ fechaInicio: '2026-12-10', fechaFin: '2026-12-01' }),
    ).rejects.toThrow(BadRequestException);
  });
});
