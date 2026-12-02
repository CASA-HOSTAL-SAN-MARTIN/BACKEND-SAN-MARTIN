import { Repository } from 'typeorm';
import { AsignacionCama } from '../../src/asignaciones/entities/asignacion-cama.entity';
import { Cama } from '../../src/camas/entities/cama.entity';
import { EstadoCama } from '../../src/camas/enums/estado-cama.enum';
import { Incidente } from '../../src/incidentes/entities/incidente.entity';
import { TicketMantenimiento } from '../../src/mantenimiento/entities/ticket-mantenimiento.entity';
import { Pago } from '../../src/pagos/entities/pago.entity';
import { InformesService } from '../../src/informes/informes.service';

describe('InformesService', () => {
  let service: InformesService;
  const camas = { find: jest.fn() };
  const asignaciones = { find: jest.fn() };
  const pagos = { find: jest.fn() };
  const incidentes = { find: jest.fn() };
  const mantenimiento = { find: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new InformesService(
      camas as unknown as Repository<Cama>,
      asignaciones as unknown as Repository<AsignacionCama>,
      pagos as unknown as Repository<Pago>,
      incidentes as unknown as Repository<Incidente>,
      mantenimiento as unknown as Repository<TicketMantenimiento>,
    );
  });

  it('builds occupancy rows from beds and active assignments only', async () => {
    camas.find.mockResolvedValue([
      { id: 'bed-1', estado: EstadoCama.OCUPADO, habitacion: { numero: 101 } },
      { id: 'bed-2', estado: EstadoCama.DISPONIBLE, habitacion: { numero: 101 } },
    ]);
    asignaciones.find.mockResolvedValue([
      { camaId: 'bed-1', estudianteId: 'resident-1', fechaAsignacion: new Date('2026-01-01') },
    ]);

    await expect(service.ocupacion()).resolves.toEqual({
      resumen: { totalCamas: 2, camasOcupadas: 1, camasDisponibles: 1, camasBloqueadas: 0 },
      data: [
        expect.objectContaining({ camaId: 'bed-1', residenteId: 'resident-1' }),
        expect.objectContaining({ camaId: 'bed-2', residenteId: null }),
      ],
    });
  });

  it('calculates report summaries from persisted payment, incident, and maintenance rows', async () => {
    pagos.find.mockResolvedValue([{ id: 'payment-1', monto: 1200, residenteId: 'resident-1' }]);
    incidentes.find.mockResolvedValue([{ id: 'incident-1', estado: 'en_revision' }]);
    mantenimiento.find.mockResolvedValue([{ id: 'ticket-1', estado: 'pendiente' }]);

    await expect(service.pagos()).resolves.toMatchObject({
      resumen: { totalPagos: 1, montoTotal: 1200 },
      data: [{ id: 'payment-1', monto: 1200, residenteId: 'resident-1' }],
    });
    await expect(service.convivencia()).resolves.toMatchObject({
      resumen: { totalIncidentes: 1, registrados: 0, enRevision: 1, sancionados: 0, cerrados: 0 },
    });
    await expect(service.mantenimiento()).resolves.toMatchObject({
      resumen: { totalTickets: 1, pendientes: 1, enProceso: 0, solucionados: 0 },
    });
  });
});
