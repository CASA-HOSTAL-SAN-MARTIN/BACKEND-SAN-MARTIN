import { EntityManager, Repository } from "typeorm";
import { AuditoriaQueryDto } from "../../src/auditoria/dto/auditoria-query.dto";
import { HistorialAuditoria } from "../../src/auditoria/entities/historial-auditoria.entity";
import { AuditoriaService } from "../../src/auditoria/auditoria.service";
import { OperacionAuditoria } from "../../src/auditoria/enums/operacion-auditoria.enum";

describe("AuditoriaService", () => {
  let service: AuditoriaService;
  let repository: jest.Mocked<
    Pick<Repository<HistorialAuditoria>, "findAndCount">
  >;

  beforeEach(() => {
    repository = { findAndCount: jest.fn() };
    service = new AuditoriaService(
      repository as unknown as Repository<HistorialAuditoria>,
    );
  });

  it("paginates audit entries with safe defaults and stable ordering", async () => {
    const entry = { id: "event-1" } as HistorialAuditoria;
    repository.findAndCount.mockResolvedValue([[entry], 1]);

    await expect(service.findAll({})).resolves.toEqual({
      items: [entry],
      total: 1,
      limit: 50,
      offset: 0,
    });
    expect(repository.findAndCount).toHaveBeenCalledWith({
      order: { fecha: "DESC", id: "DESC" },
      take: 50,
      skip: 0,
    });
  });

  it("writes an audit event through the operation transaction manager", async () => {
    const insert = jest.fn().mockResolvedValue(undefined);
    const manager = {
      getRepository: jest.fn().mockReturnValue({ insert }),
    } as unknown as EntityManager;
    const event = {
      usuarioId: "user-1",
      operacion: OperacionAuditoria.CREAR,
      recurso: "PAGO",
      recursoId: "payment-1",
    };

    await service.registrar(manager, event);

    expect(insert).toHaveBeenCalledWith(event);
  });

  it("uses the requested limit and offset", async () => {
    repository.findAndCount.mockResolvedValue([[], 25]);
    const query: AuditoriaQueryDto = { limit: 10, offset: 20 };

    await expect(service.findAll(query)).resolves.toMatchObject({
      total: 25,
      limit: 10,
      offset: 20,
    });
    expect(repository.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({ take: 10, skip: 20 }),
    );
  });
});
