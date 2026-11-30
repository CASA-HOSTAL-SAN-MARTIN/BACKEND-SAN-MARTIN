import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { UpdateEstadoMantenimientoDto } from '../../src/mantenimiento/dto/update-estado-mantenimiento.dto';
import { HistorialEstadoMantenimiento } from '../../src/mantenimiento/entities/historial-estado-mantenimiento.entity';
import { ReporteMantenimiento } from '../../src/mantenimiento/entities/reporte-mantenimiento.entity';
import { EstadoMantenimiento } from '../../src/mantenimiento/enums/estado-mantenimiento.enum';
import { MantenimientoService } from '../../src/mantenimiento/mantenimiento.service';

describe('MantenimientoService', () => {
  let service: MantenimientoService;
  let reporteRepository: jest.Mocked<
    Pick<Repository<ReporteMantenimiento>, 'find' | 'findOne' | 'save'>
  >;
  let historialRepository: jest.Mocked<
    Pick<Repository<HistorialEstadoMantenimiento>, 'create' | 'save'>
  >;

  const reporteId = '7d7f2d8a-5f77-4a4d-9f4b-4fd8b5ca1122';

  beforeEach(() => {
    reporteRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };
    historialRepository = {
      create: jest.fn(),
      save: jest.fn(),
    };

    service = new MantenimientoService(
      reporteRepository as unknown as Repository<ReporteMantenimiento>,
      historialRepository as unknown as Repository<HistorialEstadoMantenimiento>,
    );
  });

  it('consulta reportes de mantenimiento', async () => {
    const reportes = [{ id: reporteId, estado: EstadoMantenimiento.PENDIENTE }] as ReporteMantenimiento[];
    reporteRepository.find.mockResolvedValue(reportes);

    const result = await service.findAll();

    expect(reporteRepository.find).toHaveBeenCalledWith({
      relations: { historial: true },
      order: { createdAt: 'DESC', historial: { createdAt: 'DESC' } },
    });
    expect(result).toEqual(reportes);
  });

  it('consulta un reporte por identificador', async () => {
    const reporte = { id: reporteId, estado: EstadoMantenimiento.PENDIENTE } as ReporteMantenimiento;
    reporteRepository.findOne.mockResolvedValue(reporte);

    const result = await service.findOne(reporteId);

    expect(result).toEqual(reporte);
  });

  it('lanza NotFoundException cuando el reporte no existe', async () => {
    reporteRepository.findOne.mockResolvedValue(null);

    await expect(service.findOne(reporteId)).rejects.toThrow(NotFoundException);
  });

  it('actualiza el estado y registra el historial', async () => {
    const reporte = {
      id: reporteId,
      estado: EstadoMantenimiento.PENDIENTE,
      historial: [],
    } as unknown as ReporteMantenimiento;
    const actualizado = {
      ...reporte,
      estado: EstadoMantenimiento.EN_PROCESO,
      historial: [{ estadoAnterior: EstadoMantenimiento.PENDIENTE, estadoNuevo: EstadoMantenimiento.EN_PROCESO }],
    } as unknown as ReporteMantenimiento;

    reporteRepository.findOne
      .mockResolvedValueOnce(reporte)
      .mockResolvedValueOnce(actualizado);
    reporteRepository.save.mockImplementation(async (entity) => entity as ReporteMantenimiento);
    historialRepository.create.mockImplementation((input) => input as HistorialEstadoMantenimiento);
    historialRepository.save.mockImplementation(async (entity) => entity as HistorialEstadoMantenimiento);

    const dto: UpdateEstadoMantenimientoDto = {
      estado: EstadoMantenimiento.EN_PROCESO,
      observacion: 'Técnico asignado',
      actualizadoPor: 'user-1',
    };

    const result = await service.updateEstado(reporteId, dto);

    expect(reporteRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: reporteId, estado: EstadoMantenimiento.EN_PROCESO }),
    );
    expect(historialRepository.create).toHaveBeenCalledWith({
      reporteId,
      estadoAnterior: EstadoMantenimiento.PENDIENTE,
      estadoNuevo: EstadoMantenimiento.EN_PROCESO,
      observacion: 'Técnico asignado',
      actualizadoPor: 'user-1',
    });
    expect(historialRepository.save).toHaveBeenCalled();
    expect(result.estado).toBe(EstadoMantenimiento.EN_PROCESO);
  });
});
