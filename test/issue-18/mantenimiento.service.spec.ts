import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import type { DeepPartial } from 'typeorm';
import { UpdateEstadoMantenimientoDto } from '../../src/mantenimiento/dto/update-estado-mantenimiento.dto';
import { CreateReporteDanoDto } from '../../src/mantenimiento/dto/create-reporte-dano.dto';
import { UpdateTicketMantenimientoDto } from '../../src/mantenimiento/dto/update-ticket-mantenimiento.dto';
import { HistorialEstadoMantenimiento } from '../../src/mantenimiento/entities/historial-estado-mantenimiento.entity';
import { ReporteMantenimiento } from '../../src/mantenimiento/entities/reporte-mantenimiento.entity';
import { TicketMantenimiento } from '../../src/mantenimiento/entities/ticket-mantenimiento.entity';
import { EstadoMantenimiento } from '../../src/mantenimiento/enums/estado-mantenimiento.enum';
import { MantenimientoService } from '../../src/mantenimiento/mantenimiento.service';
import { ReporteDanoEvidenceStorageService } from '../../src/mantenimiento/reporte-dano-evidence-storage.service';

describe('MantenimientoService', () => {
  let service: MantenimientoService;
  let reportRepository: Pick<Repository<ReporteMantenimiento>, 'find' | 'findOne' | 'save'>;
  let historyRepository: Pick<Repository<HistorialEstadoMantenimiento>, 'create' | 'save'>;
  let ticketRepository: Pick<Repository<TicketMantenimiento>, 'create' | 'find' | 'findOne' | 'save'>;
  let evidenceStorage: Pick<ReporteDanoEvidenceStorageService, 'store'>;

  beforeEach(() => {
    reportRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };
    historyRepository = {
      create: jest.fn(
        (value: DeepPartial<HistorialEstadoMantenimiento>) => value as HistorialEstadoMantenimiento,
      ),
      save: jest.fn(),
    } as unknown as Pick<Repository<HistorialEstadoMantenimiento>, 'create' | 'save'>;
    ticketRepository = {
      create: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };
    evidenceStorage = { store: jest.fn() };
    service = new MantenimientoService(
      reportRepository as Repository<ReporteMantenimiento>,
      historyRepository as Repository<HistorialEstadoMantenimiento>,
      ticketRepository as Repository<TicketMantenimiento>,
      evidenceStorage as ReporteDanoEvidenceStorageService,
    );
  });

  it('keeps maintenance reports and tickets available as separate lists', async () => {
    const reports = [{ id: 'report-1' }] as ReporteMantenimiento[];
    (reportRepository.find as jest.Mock).mockResolvedValue(reports);
    await expect(service.findAll()).resolves.toBe(reports);

    const tickets = [{ id: 'ticket-1' }] as TicketMantenimiento[];
    (ticketRepository.find as jest.Mock).mockResolvedValue(tickets);

    await expect(service.findTickets()).resolves.toBe(tickets);
    expect(ticketRepository.find).toHaveBeenCalledWith({ order: { createdAt: 'DESC' } });
  });

  it('updates existing maintenance reports and records status history', async () => {
    const report = {
      id: 'report-1',
      estado: EstadoMantenimiento.PENDIENTE,
    } as ReporteMantenimiento;
    (reportRepository.findOne as jest.Mock).mockResolvedValue(report);
    (reportRepository.save as jest.Mock).mockResolvedValue(report);
    (historyRepository.save as jest.Mock).mockResolvedValue(undefined);

    await service.updateEstado('report-1', {
      estado: EstadoMantenimiento.EN_PROCESO,
      observacion: 'Técnico asignado',
    } as UpdateEstadoMantenimientoDto);

    expect(report.estado).toBe(EstadoMantenimiento.EN_PROCESO);
    expect(historyRepository.create).toHaveBeenCalledWith({
      reporteId: 'report-1',
      estadoAnterior: EstadoMantenimiento.PENDIENTE,
      estadoNuevo: EstadoMantenimiento.EN_PROCESO,
      observacion: 'Técnico asignado',
      actualizadoPor: null,
    });
  });

  it('persists status updates and reports missing tickets', async () => {
    const ticket = { id: 'ticket-1', estado: 'pendiente' } as TicketMantenimiento;
    (ticketRepository.findOne as jest.Mock).mockResolvedValue(ticket);
    (ticketRepository.save as jest.Mock).mockImplementation((value) => Promise.resolve(value));

    const updated = await service.updateTicketStatus('ticket-1', {
      estado: 'en_proceso',
    } as UpdateTicketMantenimientoDto);
    expect(updated.estado).toBe('en_proceso');
    expect(ticketRepository.save).toHaveBeenCalledWith(ticket);

    (ticketRepository.findOne as jest.Mock).mockResolvedValue(null);
    await expect(service.updateTicketStatus('missing', { estado: 'solucionado' } as UpdateTicketMantenimientoDto))
      .rejects.toBeInstanceOf(NotFoundException);
  });

  it('lists only the requesting resident reports unless monitor access is requested', async () => {
    (ticketRepository.find as jest.Mock).mockResolvedValue([]);

    await service.findReports('resident-1');
    expect(ticketRepository.find).toHaveBeenLastCalledWith({
      where: { reportadoPorId: 'resident-1' },
      order: { createdAt: 'DESC' },
    });

    await service.findReports();
    expect(ticketRepository.find).toHaveBeenLastCalledWith({
      where: {},
      order: { createdAt: 'DESC' },
    });
  });

  it('requires an image or a reason and saves resident reports as pending maintenance tickets', async () => {
    const dto: CreateReporteDanoDto = {
      habitacion: '204',
      descripcion: 'La ducha no tiene presión de agua.',
      prioridad: 'alta',
      motivoSinEvidencia: 'No pude tomar una foto.',
    };
    await expect(service.createReport({ ...dto, motivoSinEvidencia: undefined }, 'resident-1'))
      .rejects.toBeInstanceOf(BadRequestException);

    await service.createReport(dto, 'resident-1');
    expect(ticketRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      ubicacion: '204',
      descripcion: 'La ducha no tiene presión de agua.',
      prioridad: 'alta',
      estado: 'pendiente',
      reportadoPorId: 'resident-1',
      motivoSinEvidencia: 'No pude tomar una foto.',
      evidenciaUrl: null,
    }));
    expect(ticketRepository.save).toHaveBeenCalled();
  });

  it('stores the uploaded image and links it to the maintenance ticket', async () => {
    (evidenceStorage.store as jest.Mock).mockResolvedValue('/uploads/reportes-danos/ticket/photo.png');
    const file = {
      originalname: 'photo.png',
      mimetype: 'image/png',
      buffer: Buffer.from('image'),
      size: 5,
    };

    await service.createReport({
      habitacion: '204',
      descripcion: 'La ventana no cierra correctamente.',
      prioridad: 'media',
    }, 'resident-1', file);

    expect(evidenceStorage.store).toHaveBeenCalledWith(expect.any(String), file);
    expect(ticketRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      evidenciaUrl: '/uploads/reportes-danos/ticket/photo.png',
      motivoSinEvidencia: null,
    }));
  });
});
