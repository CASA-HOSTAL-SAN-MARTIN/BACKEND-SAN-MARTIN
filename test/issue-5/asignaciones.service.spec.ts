import { ConflictException, NotFoundException } from "@nestjs/common";
import { DataSource, EntityManager, Repository } from "typeorm";
import { Cama } from "../../src/camas/entities/cama.entity";
import { EstadoCama } from "../../src/camas/enums/estado-cama.enum";
import { CreateAsignacionCamaDto } from "../../src/asignaciones/dto/create-asignacion-cama.dto";
import { AsignacionCama } from "../../src/asignaciones/entities/asignacion-cama.entity";
import { AsignacionesService } from "../../src/asignaciones/asignaciones.service";
import { AuditoriaService } from "../../src/auditoria/auditoria.service";
import { EntradaListaEspera } from "../../src/lista-espera/entities/entrada-lista-espera.entity";
import { EstadoListaEspera } from "../../src/lista-espera/enums/estado-lista-espera.enum";
import { Aspirante } from "../../src/aspirantes/entities/aspirante.entity";

describe("AsignacionesService transactions", () => {
  let service: AsignacionesService;
  let camasRepository: jest.Mocked<Pick<Repository<Cama>, "findOne" | "save">>;
  let asignacionesRepository: jest.Mocked<
    Pick<Repository<AsignacionCama>, "create" | "find" | "findOne" | "save">
  >;
  let listaEsperaRepository: jest.Mocked<
    Pick<Repository<EntradaListaEspera>, "findOne" | "save">
  >;
  let aspirantesRepository: jest.Mocked<Pick<Repository<Aspirante>, "findOne">>;
  let dataSource: DataSource;
  let auditoriaService: jest.Mocked<Pick<AuditoriaService, "registrar">>;

  const dto: CreateAsignacionCamaDto = {
    estudianteId: "student-1",
    camaId: "cama-01",
    fechaAsignacion: "2026-02-01T10:00:00.000Z",
  };

  beforeEach(() => {
    camasRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
    };
    asignacionesRepository = {
      create: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };
    listaEsperaRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn(),
    };
    aspirantesRepository = { findOne: jest.fn().mockResolvedValue(null) };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === Cama) return camasRepository;
        if (entity === EntradaListaEspera) return listaEsperaRepository;
        if (entity === Aspirante) return aspirantesRepository;
        return asignacionesRepository;
      }),
    } as unknown as EntityManager;
    dataSource = {
      transaction: jest.fn(
        async <T>(runInTransaction: (manager: EntityManager) => Promise<T>) =>
          runInTransaction(manager),
      ),
    } as unknown as DataSource;
    auditoriaService = {
      registrar: jest.fn().mockResolvedValue(undefined),
    };
    service = new AsignacionesService(
      asignacionesRepository as unknown as Repository<AsignacionCama>,
      dataSource,
      auditoriaService as unknown as AuditoriaService,
    );
  });

  it("locks an available bed, saves the assignment, and marks the bed occupied", async () => {
    const cama = { id: "cama-01", estado: EstadoCama.DISPONIBLE } as Cama;
    const assignment = {
      id: "assignment-1",
      estudianteId: dto.estudianteId,
      camaId: dto.camaId,
      fechaAsignacion: new Date(dto.fechaAsignacion!),
      fechaFinalizacion: null,
    } as AsignacionCama;
    camasRepository.findOne.mockResolvedValue(cama);
    asignacionesRepository.findOne.mockResolvedValue(null);
    asignacionesRepository.create.mockReturnValue(assignment);
    asignacionesRepository.save.mockResolvedValue(assignment);
    camasRepository.save.mockResolvedValue({
      ...cama,
      estado: EstadoCama.OCUPADO,
    });

    await expect(service.create(dto, "user-1")).resolves.toEqual(assignment);

    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(camasRepository.findOne).toHaveBeenCalledWith({
      where: { id: dto.camaId },
      lock: { mode: "pessimistic_write" },
    });
    expect(asignacionesRepository.findOne).toHaveBeenNthCalledWith(1, {
      where: { camaId: dto.camaId, fechaFinalizacion: expect.anything() },
    });
    expect(asignacionesRepository.findOne).toHaveBeenNthCalledWith(2, {
      where: {
        estudianteId: dto.estudianteId,
        fechaFinalizacion: expect.anything(),
      },
    });
    expect(asignacionesRepository.create).toHaveBeenCalledWith({
      estudianteId: dto.estudianteId,
      camaId: dto.camaId,
      fechaAsignacion: new Date(dto.fechaAsignacion!),
      fechaFinalizacion: null,
    });
    expect(asignacionesRepository.save).toHaveBeenCalledWith(assignment);
    expect(camasRepository.save).toHaveBeenCalledWith({
      ...cama,
      estado: EstadoCama.OCUPADO,
    });
    expect(auditoriaService.registrar).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        usuarioId: "user-1",
        recurso: "ASIGNACION_CAMA",
        recursoId: assignment.id,
      }),
    );
  });

  it("marks the matching waitlist entry as assigned in the same transaction", async () => {
    const cama = { id: dto.camaId, estado: EstadoCama.DISPONIBLE } as Cama;
    const assignment = {
      id: "assignment-1",
      estudianteId: dto.estudianteId,
      camaId: dto.camaId,
      fechaAsignacion: new Date(dto.fechaAsignacion!),
      fechaFinalizacion: null,
    } as AsignacionCama;
    const entry = {
      id: "entry-1",
      aspiranteId: dto.estudianteId,
      estado: EstadoListaEspera.PENDIENTE,
    } as EntradaListaEspera;
    camasRepository.findOne.mockResolvedValue(cama);
    asignacionesRepository.findOne.mockResolvedValue(null);
    asignacionesRepository.create.mockReturnValue(assignment);
    asignacionesRepository.save.mockResolvedValue(assignment);
    camasRepository.save.mockResolvedValue(cama);
    listaEsperaRepository.findOne.mockResolvedValue(entry);
    listaEsperaRepository.save.mockResolvedValue({
      ...entry,
      estado: EstadoListaEspera.ASIGNADO,
    });

    await service.create(dto, "user-1");

    expect(listaEsperaRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ estado: EstadoListaEspera.ASIGNADO }),
    );
  });

  it("does not assign a bed to an applicant who has been retired", async () => {
    aspirantesRepository.findOne.mockResolvedValue({
      id: dto.estudianteId,
      activo: false,
    } as Aspirante);

    await expect(service.create(dto, "user-1")).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(asignacionesRepository.save).not.toHaveBeenCalled();
    expect(camasRepository.findOne).not.toHaveBeenCalled();
  });

  it.each([EstadoCama.OCUPADO, EstadoCama.BLOQUEADO])(
    "rejects a bed whose state is %s",
    async (estado) => {
      camasRepository.findOne.mockResolvedValue({
        id: dto.camaId,
        estado,
      } as Cama);
      asignacionesRepository.findOne.mockResolvedValue(null);

      await expect(service.create(dto, "user-1")).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(asignacionesRepository.save).not.toHaveBeenCalled();
      expect(camasRepository.save).not.toHaveBeenCalled();
    },
  );

  it("rejects a nominally available bed that already has an active assignment", async () => {
    camasRepository.findOne.mockResolvedValue({
      id: dto.camaId,
      estado: EstadoCama.DISPONIBLE,
    } as Cama);
    asignacionesRepository.findOne.mockResolvedValue({
      id: "existing-assignment",
      camaId: dto.camaId,
      fechaFinalizacion: null,
    } as AsignacionCama);

    await expect(service.create(dto, "user-1")).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(asignacionesRepository.save).not.toHaveBeenCalled();
    expect(camasRepository.save).not.toHaveBeenCalled();
  });

  it("rejects a student that already has an active assignment on another bed", async () => {
    camasRepository.findOne.mockResolvedValue({
      id: dto.camaId,
      estado: EstadoCama.DISPONIBLE,
    } as Cama);
    asignacionesRepository.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: "existing-assignment",
        estudianteId: dto.estudianteId,
        fechaFinalizacion: null,
      } as AsignacionCama);

    await expect(service.create(dto, "user-1")).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(asignacionesRepository.save).not.toHaveBeenCalled();
  });

  it("reports an unknown bed without attempting to create an assignment", async () => {
    camasRepository.findOne.mockResolvedValue(null);

    await expect(service.create(dto, "user-1")).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(asignacionesRepository.findOne).not.toHaveBeenCalled();
    expect(asignacionesRepository.save).not.toHaveBeenCalled();
  });

  it("propagates persistence errors so the transaction can roll back", async () => {
    const persistenceError = new Error("bed update failed");
    camasRepository.findOne.mockResolvedValue({
      id: dto.camaId,
      estado: EstadoCama.DISPONIBLE,
    } as Cama);
    asignacionesRepository.findOne.mockResolvedValue(null);
    asignacionesRepository.create.mockReturnValue({
      id: "assignment-1",
    } as AsignacionCama);
    asignacionesRepository.save.mockResolvedValue({
      id: "assignment-1",
    } as AsignacionCama);
    camasRepository.save.mockRejectedValue(persistenceError);

    await expect(service.create(dto, "user-1")).rejects.toBe(persistenceError);
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
  });
});
