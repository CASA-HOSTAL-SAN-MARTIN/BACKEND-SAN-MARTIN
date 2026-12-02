import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AsignacionCama } from '../asignaciones/entities/asignacion-cama.entity';
import { Cama } from '../camas/entities/cama.entity';
import { EstadoCama } from '../camas/enums/estado-cama.enum';
import { Incidente } from '../incidentes/entities/incidente.entity';
import { TicketMantenimiento } from '../mantenimiento/entities/ticket-mantenimiento.entity';
import { Pago } from '../pagos/entities/pago.entity';

@Injectable()
export class InformesService {
  constructor(
    @InjectRepository(Cama)
    private readonly camasRepository: Repository<Cama>,
    @InjectRepository(AsignacionCama)
    private readonly asignacionesRepository: Repository<AsignacionCama>,
    @InjectRepository(Pago)
    private readonly pagosRepository: Repository<Pago>,
    @InjectRepository(Incidente)
    private readonly incidentesRepository: Repository<Incidente>,
    @InjectRepository(TicketMantenimiento)
    private readonly mantenimientoRepository: Repository<TicketMantenimiento>,
  ) {}

  async ocupacion() {
    const [camas, asignaciones] = await Promise.all([
      this.camasRepository.find({ relations: { habitacion: true }, order: { id: 'ASC' } }),
      this.asignacionesRepository.find({
        where: { fechaFinalizacion: IsNull() },
        order: { fechaAsignacion: 'DESC' },
      }),
    ]);
    const activeByBed = new Map(asignaciones.map((assignment) => [assignment.camaId, assignment]));
    const rows = camas.map((cama) => {
      const activeAssignment = activeByBed.get(cama.id);
      return {
        camaId: cama.id,
        habitacion: cama.habitacion,
        estado: cama.estado,
        residenteId: activeAssignment?.estudianteId ?? null,
        fechaAsignacion: activeAssignment?.fechaAsignacion ?? null,
      };
    });
    const resumen = {
      totalCamas: camas.length,
      camasOcupadas: asignaciones.length,
      camasDisponibles: camas.filter(
        (cama) => cama.estado === EstadoCama.DISPONIBLE && !activeByBed.has(cama.id),
      ).length,
      camasBloqueadas: camas.filter((cama) => cama.estado === EstadoCama.BLOQUEADO).length,
    };
    return { resumen, data: rows };
  }

  async pagos() {
    const rows = await this.pagosRepository.find({ order: { fechaPago: 'DESC', createdAt: 'DESC' } });
    const resumen = {
      totalPagos: rows.length,
      montoTotal: rows.reduce((total, pago) => total + Number(pago.monto), 0),
    };
    return {
      resumen,
      data: rows.map((pago) => ({ ...pago, residenteId: pago.residenteId, monto: Number(pago.monto) })),
    };
  }

  async convivencia() {
    const rows = await this.incidentesRepository.find({
      relations: { implicados: true, historial: true },
      order: { fecha: 'DESC', createdAt: 'DESC' },
    });
    const resumen = {
      totalIncidentes: rows.length,
      registrados: rows.filter((item) => item.estado === 'registrado').length,
      enRevision: rows.filter((item) => item.estado === 'en_revision').length,
      sancionados: rows.filter((item) => item.estado === 'sancionado').length,
      cerrados: rows.filter((item) => item.estado === 'cerrado').length,
    };
    return { resumen, data: rows };
  }

  async mantenimiento() {
    const rows = await this.mantenimientoRepository.find({ order: { createdAt: 'DESC' } });
    const resumen = {
      totalTickets: rows.length,
      pendientes: rows.filter((item) => item.estado === 'pendiente').length,
      enProceso: rows.filter((item) => item.estado === 'en_proceso').length,
      solucionados: rows.filter((item) => item.estado === 'solucionado').length,
    };
    return { resumen, data: rows };
  }
}
