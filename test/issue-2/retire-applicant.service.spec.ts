import { ConflictException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { AuditoriaService } from '../../src/auditoria/auditoria.service';
import { AsignacionCama } from '../../src/asignaciones/entities/asignacion-cama.entity';
import { Usuario } from '../../src/auth/entities/usuario.entity';
import { Aspirante } from '../../src/aspirantes/entities/aspirante.entity';
import { EntradaListaEspera } from '../../src/lista-espera/entities/entrada-lista-espera.entity';
import { Solicitud } from '../../src/solicitudes/entities/solicitud.entity';
import { EstadoSolicitud } from '../../src/solicitudes/enums/estado-solicitud.enum';
import { SolicitudesService } from '../../src/solicitudes/solicitudes.service';

describe('SolicitudesService applicant retirement', () => {
  const solicitud = {
    id: 'request-1',
    estado: EstadoSolicitud.APROBADA,
  } as Solicitud;
  const aspirante = {
    id: 'applicant-1',
    usuarioId: 'user-1',
    activo: true,
  } as Aspirante;
  const usuario = {
    id: 'user-1',
    solicitud,
    activo: true,
    tokenVersion: 0,
    passwordSetupTokenHash: 'setup-hash',
    passwordSetupTokenExpiresAt: new Date(),
  } as Usuario;
  const entrada = {
    id: 'wait-1',
    aspiranteId: aspirante.id,
    estado: 'pendiente',
  } as EntradaListaEspera;
  let service: SolicitudesService;
  let repositories: Map<unknown, { findOne: jest.Mock; save: jest.Mock }>;
  let audit: jest.Mocked<Pick<AuditoriaService, 'registrar'>>;

  beforeEach(() => {
    const records = {
      [Solicitud.name]: { ...solicitud },
      [Aspirante.name]: { ...aspirante },
      [Usuario.name]: { ...usuario },
      [EntradaListaEspera.name]: { ...entrada },
    };
    repositories = new Map();
    for (const entity of [Solicitud, Aspirante, Usuario, EntradaListaEspera, AsignacionCama]) {
      const key = entity.name;
      repositories.set(entity, {
        findOne: jest.fn().mockImplementation(async () =>
          key === AsignacionCama.name ? null : records[key as keyof typeof records] ?? null,
        ),
        save: jest.fn().mockImplementation(async (record) => record),
      });
    }

    const manager = {
      getRepository: (entity: unknown) => repositories.get(entity),
    };
    const dataSource = {
      transaction: jest.fn(async (work: (transactionManager: typeof manager) => unknown) =>
        work(manager)),
    };
    audit = { registrar: jest.fn().mockResolvedValue(undefined) };
    service = new SolicitudesService(
      {} as Repository<Solicitud>,
      dataSource as unknown as DataSource,
      {} as never,
      audit as unknown as AuditoriaService,
    );
  });

  it('cancels the request, disables login, retires the waitlist record, and records the reason', async () => {
    const updatedSolicitud = {
      ...solicitud,
      estado: EstadoSolicitud.APROBADA,
      save: undefined,
    } as Solicitud;
    (repositories.get(Solicitud)!.findOne as jest.Mock).mockResolvedValue(updatedSolicitud);
    (repositories.get(Usuario)!.findOne as jest.Mock).mockResolvedValue({ ...usuario });
    (repositories.get(Aspirante)!.findOne as jest.Mock).mockResolvedValue({ ...aspirante });
    (repositories.get(EntradaListaEspera)!.findOne as jest.Mock).mockResolvedValue({ ...entrada });

    const result = await service.retireSolicitud(
      solicitud.id,
      { motivo: 'La persona desistió del proceso.' },
      'admin-1',
    );

    expect(result).toMatchObject({
      estado: EstadoSolicitud.CANCELADA,
      motivoCancelacion: 'La persona desistió del proceso.',
    });
    expect(repositories.get(Aspirante)!.save).toHaveBeenCalledWith(expect.objectContaining({
      activo: false,
      motivoBaja: 'La persona desistió del proceso.',
    }));
    expect(repositories.get(EntradaListaEspera)!.save).toHaveBeenCalledWith(expect.objectContaining({
      estado: 'retirado',
    }));
    expect(repositories.get(Usuario)!.save).toHaveBeenCalledWith(expect.objectContaining({
      activo: false,
      tokenVersion: 1,
      passwordSetupTokenHash: null,
      passwordSetupTokenExpiresAt: null,
    }));
    expect(audit.registrar).toHaveBeenCalledTimes(2);
  });

  it('blocks retirement when the applicant has an active room assignment', async () => {
    const assignmentRepository = repositories.get(AsignacionCama)!;
    assignmentRepository.findOne.mockResolvedValue({ id: 'assignment-1' });
    (repositories.get(Solicitud)!.findOne as jest.Mock).mockResolvedValue({ ...solicitud });
    (repositories.get(Usuario)!.findOne as jest.Mock).mockResolvedValue({ ...usuario });
    (repositories.get(Aspirante)!.findOne as jest.Mock).mockResolvedValue({ ...aspirante });

    await expect(service.retireSolicitud(
      solicitud.id,
      { motivo: 'La persona desistió del proceso.' },
      'admin-1',
    )).rejects.toBeInstanceOf(ConflictException);
    expect(repositories.get(Aspirante)!.save).not.toHaveBeenCalled();
    expect(repositories.get(Usuario)!.save).not.toHaveBeenCalled();
    expect(audit.registrar).not.toHaveBeenCalled();
  });
});
