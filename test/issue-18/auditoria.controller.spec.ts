import { Reflector } from "@nestjs/core";
import { Role } from "../../src/common/enums/roles.enum";
import { ROLES_KEY } from "../../src/auth/roles.decorator";
import { AuditoriaPageDto } from "../../src/auditoria/dto/auditoria-page.dto";
import { AuditoriaQueryDto } from "../../src/auditoria/dto/auditoria-query.dto";
import { AuditoriaController } from "../../src/auditoria/auditoria.controller";
import { AuditoriaService } from "../../src/auditoria/auditoria.service";

describe("AuditoriaController", () => {
  it("restricts history queries to the system administrator", () => {
    const reflector = new Reflector();

    expect(reflector.get<Role[]>(ROLES_KEY, AuditoriaController)).toEqual([
      Role.ADMIN_SISTEMA,
    ]);
  });

  it("delegates paginated history queries to the service", async () => {
    const page: AuditoriaPageDto = {
      items: [],
      total: 0,
      limit: 15,
      offset: 30,
    };
    const service = {
      findAll: jest.fn().mockResolvedValue(page),
    } as unknown as AuditoriaService;
    const controller = new AuditoriaController(service);
    const query: AuditoriaQueryDto = { limit: 15, offset: 30 };

    await expect(controller.findAll(query)).resolves.toEqual(page);
    expect(service.findAll).toHaveBeenCalledWith(query);
  });
});
