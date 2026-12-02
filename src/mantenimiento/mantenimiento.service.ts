import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { UploadedEvidenceFile } from '../inventario/interfaces/uploaded-evidence-file.interface';
import { CreateReporteDanoDto } from './dto/create-reporte-dano.dto';
import { UpdateEstadoMantenimientoDto } from './dto/update-estado-mantenimiento.dto';
import { UpdateTicketMantenimientoDto } from './dto/update-ticket-mantenimiento.dto';
import { HistorialEstadoMantenimiento } from './entities/historial-estado-mantenimiento.entity';
import { ReporteMantenimiento } from './entities/reporte-mantenimiento.entity';
import { TicketMantenimiento } from './entities/ticket-mantenimiento.entity';
import { ReporteDanoEvidenceStorageService } from './reporte-dano-evidence-storage.service';

@Injectable()
export class MantenimientoService {
  constructor(
    @InjectRepository(ReporteMantenimiento)
    private readonly reporteRepository: Repository<ReporteMantenimiento>,
    @InjectRepository(HistorialEstadoMantenimiento)
    private readonly historialRepository: Repository<HistorialEstadoMantenimiento>,
    @InjectRepository(TicketMantenimiento)
    private readonly ticketsRepository: Repository<TicketMantenimiento>,
    private readonly evidenceStorage: ReporteDanoEvidenceStorageService,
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

  findTickets(): Promise<TicketMantenimiento[]> {
    return this.ticketsRepository.find({ order: { createdAt: 'DESC' } });
  }

  findReports(reportadoPorId?: string): Promise<TicketMantenimiento[]> {
    return this.ticketsRepository.find({
      where: reportadoPorId ? { reportadoPorId } : {},
      order: { createdAt: 'DESC' },
    });
  }

  async createReport(
    dto: CreateReporteDanoDto,
    reportadoPorId: string,
    file?: UploadedEvidenceFile,
  ): Promise<TicketMantenimiento> {
    if (!file && !dto.motivoSinEvidencia?.trim()) {
      throw new BadRequestException('Adjunta una foto o explica por qué no puedes adjuntarla.');
    }

    const id = randomUUID();
    const evidenciaUrl = file ? await this.evidenceStorage.store(id, file) : null;
    const ticket = this.ticketsRepository.create({
      id,
      ubicacion: dto.habitacion.trim(),
      descripcion: dto.descripcion.trim(),
      prioridad: dto.prioridad,
      estado: 'pendiente',
      reportadoPorId,
      motivoSinEvidencia: file ? null : dto.motivoSinEvidencia!.trim(),
      evidenciaUrl,
    });
    return this.ticketsRepository.save(ticket);
  }

  async updateTicketStatus(
    id: string,
    dto: UpdateTicketMantenimientoDto,
  ): Promise<TicketMantenimiento> {
    const ticket = await this.ticketsRepository.findOne({ where: { id } });
    if (!ticket) throw new NotFoundException(`No existe el ticket de mantenimiento ${id}`);
    ticket.estado = dto.estado;
    return this.ticketsRepository.save(ticket);
  }
}
