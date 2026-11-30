import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateEstadoMantenimientoDto } from './dto/update-estado-mantenimiento.dto';
import { HistorialEstadoMantenimiento } from './entities/historial-estado-mantenimiento.entity';
import { ReporteMantenimiento } from './entities/reporte-mantenimiento.entity';

@Injectable()
export class MantenimientoService {
  constructor(
    @InjectRepository(ReporteMantenimiento)
    private readonly reporteRepository: Repository<ReporteMantenimiento>,
    @InjectRepository(HistorialEstadoMantenimiento)
    private readonly historialRepository: Repository<HistorialEstadoMantenimiento>,
  ) {}

  async findAll(): Promise<ReporteMantenimiento[]> {
    return this.reporteRepository.find({
      relations: { historial: true },
      order: { createdAt: 'DESC', historial: { createdAt: 'DESC' } },
    });
  }

  async findOne(id: string): Promise<ReporteMantenimiento> {
    const reporte = await this.reporteRepository.findOne({
      where: { id },
      relations: { historial: true },
      order: { historial: { createdAt: 'DESC' } },
    });

    if (!reporte) {
      throw new NotFoundException(`No existe un reporte de mantenimiento con el identificador ${id}`);
    }

    return reporte;
  }

  async updateEstado(
    id: string,
    dto: UpdateEstadoMantenimientoDto,
  ): Promise<ReporteMantenimiento> {
    const reporte = await this.findOne(id);
    const estadoAnterior = reporte.estado;

    reporte.estado = dto.estado;
    await this.reporteRepository.save(reporte);

    const historial = this.historialRepository.create({
      reporteId: reporte.id,
      estadoAnterior,
      estadoNuevo: dto.estado,
      observacion: dto.observacion ?? null,
      actualizadoPor: dto.actualizadoPor ?? null,
    });
    await this.historialRepository.save(historial);

    return this.findOne(id);
  }
}
