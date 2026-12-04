import { NotFoundException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { AsignacionesController } from '../../src/asignaciones/asignaciones.controller';
import { AsignacionesService } from '../../src/asignaciones/asignaciones.service';
import { AsignacionCama } from '../../src/asignaciones/entities/asignacion-cama.entity';
import { Aspirante } from '../../src/aspirantes/entities/aspirante.entity';
import { Cama } from '../../src/camas/entities/cama.entity';
import { AuditoriaService } from '../../src/auditoria/auditoria.service';

describe('Asignación activa por estudiante', () => {
  let service: AsignacionesService;
  let asignacionesRepository: jest.Mocked<
    Pick<Repository<AsignacionCama>, 'findOne'>
  >;
  let aspirantesRepository: jest.Mocked<Pick<Repository<Aspirante>, 'findOne'>>;
  let camasRepository: jest.Mocked<Pick<Repository<Cama>, 'find' | 'findOne'>>;

  const estudiante = {
    id: 'est-1',
    nombreCompleto: 'Laura Gómez',
    numDoc: '1023456789',
    programa: 'Ingeniería de Sistemas',
    activo: true,
  } as Aspirante;
  const asignacion = {
    id: 'asignacion-1',
    estudianteId: 'est-1',
    camaId: 'cama-2',
    fechaAsignacion: new Date('2026-03-01T10:00:00.000Z'),
    fechaFinalizacion: null,
  } as AsignacionCama;
  const camaAsignada = {
    id: 'cama-2',
    habitacion: { id: 'hab-101', numero: 101 },
  } as Cama;

  beforeEach(() => {
    asignacionesRepository = { findOne: jest.fn() };
    aspirantesRepository = { findOne: jest.fn() };
    camasRepository = { find: jest.fn(), findOne: jest.fn() };

    const dataSource = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === Aspirante) return aspirantesRepository;
        if (entity === Cama) return camasRepository;
        throw new Error('Repositorio no esperado');
      }),
    } as unknown as DataSource;

    service = new AsignacionesService(
      asignacionesRepository as unknown as Repository<AsignacionCama>,
      dataSource,
      { registrar: jest.fn() } as unknown as AuditoriaService,
    );
  });

  it('devuelve al estudiante y la cama de su asignación activa', async () => {
    aspirantesRepository.findOne.mockResolvedValue(estudiante);
    asignacionesRepository.findOne.mockResolvedValue(asignacion);
    camasRepository.findOne.mockResolvedValue(camaAsignada);
    camasRepository.find.mockResolvedValue([
      { id: 'cama-1' } as Cama,
      camaAsignada,
    ]);

    await expect(service.findActiveByStudent('est-1')).resolves.toEqual({
      estudiante: {
        id: 'est-1',
        nombreCompleto: 'Laura Gómez',
        numDoc: '1023456789',
        programa: 'Ingeniería de Sistemas',
      },
      asignacion: {
        id: 'asignacion-1',
        fechaAsignacion: new Date('2026-03-01T10:00:00.000Z'),
      },
      cama: {
        id: 'cama-2',
        numero: 2,
        habitacion: { id: 'hab-101', numero: 101 },
      },
    });
  });

  it('permite buscar al estudiante por número de documento', async () => {
    aspirantesRepository.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(estudiante);
    asignacionesRepository.findOne.mockResolvedValue(asignacion);
    camasRepository.findOne.mockResolvedValue(camaAsignada);
    camasRepository.find.mockResolvedValue([camaAsignada]);

    await expect(
      service.findActiveByStudent('1023456789'),
    ).resolves.toMatchObject({ estudiante: { id: 'est-1' } });
    expect(aspirantesRepository.findOne).toHaveBeenNthCalledWith(1, {
      where: { id: '1023456789' },
    });
    expect(aspirantesRepository.findOne).toHaveBeenNthCalledWith(2, {
      where: { numDoc: '1023456789' },
    });
  });

  it('informa cuando el estudiante no tiene una asignación activa', async () => {
    aspirantesRepository.findOne.mockResolvedValue(estudiante);
    asignacionesRepository.findOne.mockResolvedValue(null);

    await expect(service.findActiveByStudent('est-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('delega la consulta desde el controlador al servicio', async () => {
    const respuesta = {
      estudiante: { id: 'est-1' },
      asignacion: { id: 'asignacion-1' },
      cama: { id: 'cama-2' },
    };
    const serviceMock = {
      findActiveByStudent: jest.fn().mockResolvedValue(respuesta),
    } as unknown as AsignacionesService;
    const controller = new AsignacionesController(serviceMock);

    await expect(controller.findActiveByStudent('est-1')).resolves.toEqual(
      respuesta,
    );
    expect(serviceMock.findActiveByStudent).toHaveBeenCalledWith('est-1');
  });
});
