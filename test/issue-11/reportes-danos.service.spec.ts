import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Habitacion } from '../../src/camas/entities/habitacion.entity';
import { CreateReporteDanoDto } from '../../src/reportes-danos/dto/create-reporte-dano.dto';
import { ReporteDano } from '../../src/reportes-danos/entities/reporte-dano.entity';
import { ReportesDanosService } from '../../src/reportes-danos/reportes-danos.service';

describe('ReportesDanosService', () => {
  let service: ReportesDanosService;
  let reportesRepository: jest.Mocked<
    Pick<Repository<ReporteDano>, 'create' | 'find' | 'findOne' | 'save'>
  >;
  let habitacionesRepository: jest.Mocked<
    Pick<Repository<Habitacion>, 'findOne'>
  >;

  const habitacion: Habitacion = { id: 'habitacion-01', numero: 1 };
  const dto: CreateReporteDanoDto = {
    habitacionId: habitacion.id,
    descripcion: 'Daño en la cerradura',
  };

  beforeEach(() => {
    reportesRepository = {
      create: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };
    habitacionesRepository = {
      findOne: jest.fn(),
    };
    service = new ReportesDanosService(
      reportesRepository as unknown as Repository<ReporteDano>,
      habitacionesRepository as unknown as Repository<Habitacion>,
    );
  });

  it('creates a report after finding its room', async () => {
    const reporte = { id: 'report-1', ...dto, habitacion } as ReporteDano;
    habitacionesRepository.findOne.mockResolvedValue(habitacion);
    reportesRepository.create.mockReturnValue(reporte);
    reportesRepository.save.mockResolvedValue(reporte);

    await expect(service.create(dto)).resolves.toEqual(reporte);
    expect(habitacionesRepository.findOne).toHaveBeenCalledWith({
      where: { id: habitacion.id },
    });
    expect(reportesRepository.create).toHaveBeenCalledWith({
      habitacion,
      descripcion: dto.descripcion,
    });
    expect(reportesRepository.save).toHaveBeenCalledWith(reporte);
  });

  it('rejects a report when its room does not exist', async () => {
    habitacionesRepository.findOne.mockResolvedValue(null);

    await expect(service.create(dto)).rejects.toBeInstanceOf(NotFoundException);
    expect(reportesRepository.create).not.toHaveBeenCalled();
    expect(reportesRepository.save).not.toHaveBeenCalled();
  });

  it('returns reports with their rooms ordered by report date', async () => {
    const reportes = [{ id: 'report-1', habitacion }] as ReporteDano[];
    reportesRepository.find.mockResolvedValue(reportes);

    await expect(service.findAll()).resolves.toEqual(reportes);
    expect(reportesRepository.find).toHaveBeenCalledWith({
      relations: { habitacion: true },
      order: { fechaReporte: 'DESC' },
    });
  });

  it('returns a report by id and rejects unknown ids with 404', async () => {
    const reporte = { id: 'report-1', habitacion } as ReporteDano;
    reportesRepository.findOne.mockResolvedValue(reporte);
    await expect(service.findOne('report-1')).resolves.toEqual(reporte);

    reportesRepository.findOne.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toMatchObject({
      status: 404,
    });
  });
});
