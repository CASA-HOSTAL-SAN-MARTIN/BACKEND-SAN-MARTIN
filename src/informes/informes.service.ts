import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AsignacionCama } from '../asignaciones/entities/asignacion-cama.entity';
import { Beca } from '../becas/entities/beca.entity';
import { Cama } from '../camas/entities/cama.entity';
import { Habitacion } from '../camas/entities/habitacion.entity';
import { EstadoCama } from '../camas/enums/estado-cama.enum';
import { Contrato } from '../contratos/entities/contrato.entity';
import { EstadoContrato } from '../contratos/enums/estado-contrato.enum';
import { ReporteMantenimiento } from '../mantenimiento/entities/reporte-mantenimiento.entity';
import { EstadoMantenimiento } from '../mantenimiento/enums/estado-mantenimiento.enum';
import { Pago } from '../pagos/entities/pago.entity';
import { TipoPago } from '../pagos/enums/tipo-pago.enum';
import { ReporteDano } from '../reportes-danos/entities/reporte-dano.entity';
import {
  InformeConvivenciaQueryDto,
  InformeMantenimientoQueryDto,
  InformeOcupacionQueryDto,
  InformePagosQueryDto,
} from './dto/informe-query.dto';
import {
  InformeConvivenciaDto,
  InformeMantenimientoDto,
  InformeOcupacionDto,
  InformePagosDto,
} from './dto/informes-response.dto';

@Injectable()
export class InformesService {
  constructor(
    @InjectRepository(Habitacion)
    private readonly habitacionesRepository: Repository<Habitacion>,
    @InjectRepository(Cama)
    private readonly camasRepository: Repository<Cama>,
    @InjectRepository(AsignacionCama)
    private readonly asignacionesRepository: Repository<AsignacionCama>,
    @InjectRepository(Pago)
    private readonly pagosRepository: Repository<Pago>,
    @InjectRepository(Contrato)
    private readonly contratosRepository: Repository<Contrato>,
    @InjectRepository(Beca)
    private readonly becasRepository: Repository<Beca>,
    @InjectRepository(ReporteDano)
    private readonly reportesDanosRepository: Repository<ReporteDano>,
    @InjectRepository(ReporteMantenimiento)
    private readonly reportesMantenimientoRepository: Repository<ReporteMantenimiento>,
  ) {}

  async getInformeOcupacion(
    query: InformeOcupacionQueryDto = {},
  ): Promise<InformeOcupacionDto> {
    this.validateDateRange(query.fechaInicio, query.fechaFin);

    const [habitacionesRaw, camasRaw, asignacionesRaw] = await Promise.all([
      this.habitacionesRepository.find({ order: { numero: 'ASC' } }),
      this.camasRepository.find({ order: { id: 'ASC' } }),
      this.asignacionesRepository.find({ order: { fechaAsignacion: 'DESC' } }),
    ]);

    const habitaciones = query.habitacionId
      ? habitacionesRaw.filter((hab) => hab.id === query.habitacionId)
      : habitacionesRaw;

    const camas = camasRaw.filter((cama) => {
      if (query.habitacionId && cama.habitacionId !== query.habitacionId) {
        return false;
      }
      if (query.estadoCama && cama.estado !== query.estadoCama) {
        return false;
      }
      return true;
    });

    const camaIdsFiltradas = new Set(camas.map((cama) => cama.id));
    const hasCamaFilter = Boolean(query.habitacionId || query.estadoCama);

    const asignaciones = asignacionesRaw.filter((asignacion) => {
      if (hasCamaFilter && !camaIdsFiltradas.has(asignacion.camaId)) {
        return false;
      }
      if (query.estudianteId && asignacion.estudianteId !== query.estudianteId) {
        return false;
      }
      if (query.soloActivas === true && asignacion.fechaFinalizacion !== null) {
        return false;
      }
      if (query.soloActivas === false && asignacion.fechaFinalizacion === null) {
        return false;
      }
      if (!this.isWithinDateRange(asignacion.fechaAsignacion, query.fechaInicio, query.fechaFin)) {
        return false;
      }
      return true;
    });

    return {
      generadoEn: new Date().toISOString(),
      filtrosAplicados: {
        habitacionId: query.habitacionId,
        estadoCama: query.estadoCama,
        estudianteId: query.estudianteId,
        soloActivas: query.soloActivas,
        fechaInicio: query.fechaInicio,
        fechaFin: query.fechaFin,
      },
      resumen: {
        totalHabitaciones: habitaciones.length,
        totalCamas: camas.length,
        camasDisponibles: camas.filter((cama) => cama.estado === EstadoCama.DISPONIBLE).length,
        camasOcupadas: camas.filter((cama) => cama.estado === EstadoCama.OCUPADO).length,
        camasBloqueadas: camas.filter((cama) => cama.estado === EstadoCama.BLOQUEADO).length,
        totalAsignaciones: asignaciones.length,
        asignacionesActivas: asignaciones.filter((item) => item.fechaFinalizacion === null).length,
      },
      habitaciones,
      camas,
      asignaciones,
    };
  }

  async getInformePagos(query: InformePagosQueryDto = {}): Promise<InformePagosDto> {
    this.validateDateRange(query.fechaInicio, query.fechaFin);

    const [pagosRaw, contratosRaw, becasRaw] = await Promise.all([
      this.pagosRepository.find({ order: { fechaPago: 'DESC', createdAt: 'DESC' } }),
      this.contratosRepository.find({ order: { fechaInicio: 'DESC' } }),
      this.becasRepository.find({ order: { createdAt: 'DESC' } }),
    ]);

    const pagos = pagosRaw.filter((pago) => {
      if (query.residenteId && pago.residenteId !== query.residenteId) {
        return false;
      }
      if (query.tipo && pago.tipo !== query.tipo) {
        return false;
      }
      if (query.metodoPago && pago.metodoPago !== query.metodoPago) {
        return false;
      }
      if (!this.isWithinDateRange(pago.fechaPago, query.fechaInicio, query.fechaFin)) {
        return false;
      }
      return true;
    });

    const contratos = query.residenteId
      ? contratosRaw.filter((contrato) => contrato.residenteId === query.residenteId)
      : contratosRaw;

    const becas = query.residenteId
      ? becasRaw.filter((beca) => beca.residenteId === query.residenteId)
      : becasRaw;

    const totalMensualidades = this.roundCurrency(
      pagos
        .filter((pago) => pago.tipo === TipoPago.MENSUALIDAD)
        .reduce((sum, pago) => sum + Number(pago.monto), 0),
    );
    const totalDepositos = this.roundCurrency(
      pagos
        .filter((pago) => pago.tipo === TipoPago.DEPOSITO)
        .reduce((sum, pago) => sum + Number(pago.monto), 0),
    );
    const totalRecaudado = this.roundCurrency(totalMensualidades + totalDepositos);
    const montoMensualBecas = this.roundCurrency(
      becas.reduce((sum, beca) => sum + Number(beca.montoMensual), 0),
    );

    return {
      generadoEn: new Date().toISOString(),
      filtrosAplicados: {
        residenteId: query.residenteId,
        tipo: query.tipo,
        metodoPago: query.metodoPago,
        fechaInicio: query.fechaInicio,
        fechaFin: query.fechaFin,
      },
      resumen: {
        totalRegistrosPagos: pagos.length,
        totalRecaudado,
        totalMensualidades,
        totalDepositos,
        totalContratos: contratos.length,
        contratosActivos: contratos.filter((c) => c.estado === EstadoContrato.ACTIVO).length,
        totalBecas: becas.length,
        montoMensualBecas,
      },
      pagos,
      contratos,
      becas,
    };
  }

  async getInformeConvivencia(
    query: InformeConvivenciaQueryDto = {},
  ): Promise<InformeConvivenciaDto> {
    this.validateDateRange(query.fechaInicio, query.fechaFin);

    const reportesDanosRaw = await this.reportesDanosRepository.find({
      order: { fechaReporte: 'DESC' },
    });

    const search = query.busqueda?.toLowerCase();
    const reportesDanos = reportesDanosRaw.filter((reporte) => {
      if (query.habitacionId && reporte.habitacionId !== query.habitacionId) {
        return false;
      }
      if (search && !reporte.descripcion.toLowerCase().includes(search)) {
        return false;
      }
      if (!this.isWithinDateRange(reporte.fechaReporte, query.fechaInicio, query.fechaFin)) {
        return false;
      }
      return true;
    });

    return {
      generadoEn: new Date().toISOString(),
      filtrosAplicados: {
        habitacionId: query.habitacionId,
        busqueda: query.busqueda,
        fechaInicio: query.fechaInicio,
        fechaFin: query.fechaFin,
      },
      resumen: {
        totalReportesDanos: reportesDanos.length,
        totalIncidentes: 0,
      },
      reportesDanos,
      incidentes: [],
    };
  }

  async getInformeMantenimiento(
    query: InformeMantenimientoQueryDto = {},
  ): Promise<InformeMantenimientoDto> {
    this.validateDateRange(query.fechaInicio, query.fechaFin);

    const [reportesMantenimientoRaw, reportesDanosRaw] = await Promise.all([
      this.reportesMantenimientoRepository.find({
        relations: { historial: true },
        order: { createdAt: 'DESC', historial: { createdAt: 'DESC' } },
      }),
      this.reportesDanosRepository.find({
        order: { fechaReporte: 'DESC' },
      }),
    ]);

    const ubicacionFilter = query.ubicacion?.toLowerCase();
    const reportesMantenimiento = reportesMantenimientoRaw.filter((reporte) => {
      if (query.estado && reporte.estado !== query.estado) {
        return false;
      }
      if (query.reporteDanoId && reporte.reporteDanoId !== query.reporteDanoId) {
        return false;
      }
      if (
        ubicacionFilter &&
        !(reporte.ubicacion ?? '').toLowerCase().includes(ubicacionFilter)
      ) {
        return false;
      }
      if (!this.isWithinDateRange(reporte.createdAt, query.fechaInicio, query.fechaFin)) {
        return false;
      }
      return true;
    });

    const reportesDanos = reportesDanosRaw.filter((dano) => {
      if (query.reporteDanoId && dano.id !== query.reporteDanoId) {
        return false;
      }
      if (!this.isWithinDateRange(dano.fechaReporte, query.fechaInicio, query.fechaFin)) {
        return false;
      }
      return true;
    });

    return {
      generadoEn: new Date().toISOString(),
      filtrosAplicados: {
        estado: query.estado,
        reporteDanoId: query.reporteDanoId,
        ubicacion: query.ubicacion,
        fechaInicio: query.fechaInicio,
        fechaFin: query.fechaFin,
      },
      resumen: {
        totalReportesMantenimiento: reportesMantenimiento.length,
        pendientes: reportesMantenimiento.filter(
          (r) => r.estado === EstadoMantenimiento.PENDIENTE,
        ).length,
        enProceso: reportesMantenimiento.filter(
          (r) => r.estado === EstadoMantenimiento.EN_PROCESO,
        ).length,
        solucionados: reportesMantenimiento.filter(
          (r) => r.estado === EstadoMantenimiento.SOLUCIONADO,
        ).length,
        totalReportesDanos: reportesDanos.length,
      },
      reportesMantenimiento,
      reportesDanos,
    };
  }

  private validateDateRange(fechaInicio?: string, fechaFin?: string): void {
    if (fechaInicio && fechaFin && this.toIsoDate(fechaFin) < this.toIsoDate(fechaInicio)) {
      throw new BadRequestException(
        'La fecha final del informe no puede ser anterior a la fecha inicial',
      );
    }
  }

  private isWithinDateRange(
    value: string | Date,
    fechaInicio?: string,
    fechaFin?: string,
  ): boolean {
    const target = this.toIsoDate(value);
    if (fechaInicio && target < this.toIsoDate(fechaInicio)) {
      return false;
    }
    if (fechaFin && target > this.toIsoDate(fechaFin)) {
      return false;
    }
    return true;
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
