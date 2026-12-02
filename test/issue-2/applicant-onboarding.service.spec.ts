import { ConflictException } from '@nestjs/common';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Usuario } from '../../src/auth/entities/usuario.entity';
import { Aspirante } from '../../src/aspirantes/entities/aspirante.entity';
import { ApplicantOnboardingService } from '../../src/aspirantes/applicant-onboarding.service';
import { CompleteApplicantProfileDto } from '../../src/aspirantes/dto/complete-applicant-profile.dto';
import { EntradaListaEspera } from '../../src/lista-espera/entities/entrada-lista-espera.entity';
import { Solicitud } from '../../src/solicitudes/entities/solicitud.entity';

describe('ApplicantOnboardingService', () => {
  const usuarioId = 'user-1';
  const solicitud = {
    id: 'request-1',
    nombres: 'María',
    apellidos: 'Gómez',
    numeroDocumento: 'CC-123456789',
    programaAcademico: 'Ingeniería de Sistemas',
    estado: 'aprobada',
  } as Solicitud;
  const profileDto: CompleteApplicantProfileDto = { edad: 19, promedio: 4.2 };
  let service: ApplicantOnboardingService;
  let usuarioRepository: jest.Mocked<Pick<Repository<Usuario>, 'findOne'>>;
  let aspirantesRepository: jest.Mocked<
    Pick<Repository<Aspirante>, 'create' | 'find' | 'findOne' | 'save'>
  >;
  let entriesRepository: jest.Mocked<
    Pick<Repository<EntradaListaEspera>, 'create' | 'findOne' | 'save'>
  >;
  let dataSource: DataSource;

  beforeEach(() => {
    usuarioRepository = { findOne: jest.fn() };
    aspirantesRepository = {
      create: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };
    entriesRepository = {
      create: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === Usuario) return usuarioRepository;
        if (entity === Aspirante) return aspirantesRepository;
        return entriesRepository;
      }),
    } as unknown as EntityManager;
    dataSource = {
      transaction: jest.fn(
        async <T>(runInTransaction: (manager: EntityManager) => Promise<T>) =>
          runInTransaction(manager),
      ),
    } as unknown as DataSource;
    service = new ApplicantOnboardingService(dataSource);
  });

  it('creates the profile and waitlist entry together after an approved application', async () => {
    const profile = {
      id: 'aspirant-1',
      nombreCompleto: 'María Gómez',
      numDoc: solicitud.numeroDocumento,
      programa: solicitud.programaAcademico,
      edad: profileDto.edad,
      promedio: profileDto.promedio,
      usuarioId,
    } as Aspirante;
    usuarioRepository.findOne.mockResolvedValue({ id: usuarioId, solicitud } as Usuario);
    aspirantesRepository.findOne.mockResolvedValue(null);
    aspirantesRepository.find.mockResolvedValue([]);
    aspirantesRepository.create.mockReturnValue(new Aspirante());
    aspirantesRepository.save.mockResolvedValue(profile);
    entriesRepository.findOne.mockResolvedValue(null);
    entriesRepository.create.mockReturnValue({ aspiranteId: profile.id } as EntradaListaEspera);
    entriesRepository.save.mockResolvedValue({ aspiranteId: profile.id } as EntradaListaEspera);
    const status = {
      solicitud,
      aspirante: null,
      listaEspera: null,
      asignacion: null,
    } as Awaited<ReturnType<ApplicantOnboardingService['getStatus']>>;
    const getStatus = jest.spyOn(service, 'getStatus').mockResolvedValue(status);

    await expect(service.completeProfile(usuarioId, profileDto)).resolves.toBe(status);

    expect(aspirantesRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        nombreCompleto: 'María Gómez',
        numDoc: solicitud.numeroDocumento,
        programa: solicitud.programaAcademico,
        edad: profileDto.edad,
        promedio: profileDto.promedio,
        usuarioId,
      }),
    );
    expect(entriesRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ aspiranteId: profile.id }),
    );
    expect(getStatus).toHaveBeenCalledWith(usuarioId);
  });

  it('does not create a profile before the application is approved', async () => {
    usuarioRepository.findOne.mockResolvedValue({
      id: usuarioId,
      solicitud: { ...solicitud, estado: 'en_revision' },
    } as Usuario);

    await expect(
      service.completeProfile(usuarioId, profileDto),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(aspirantesRepository.save).not.toHaveBeenCalled();
    expect(entriesRepository.save).not.toHaveBeenCalled();
  });
});
