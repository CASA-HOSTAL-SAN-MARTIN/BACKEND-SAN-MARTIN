import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { EntityManager, Repository } from "typeorm";
import { AuditoriaQueryDto } from "./dto/auditoria-query.dto";
import { AuditoriaPageDto } from "./dto/auditoria-page.dto";
import { HistorialAuditoria } from "./entities/historial-auditoria.entity";
import { OperacionAuditoria } from "./enums/operacion-auditoria.enum";

@Injectable()
export class AuditoriaService {
  constructor(
    @InjectRepository(HistorialAuditoria)
    private readonly historialRepository: Repository<HistorialAuditoria>,
  ) {}

  async registrar(
    manager: EntityManager,
    registro: {
      usuarioId: string;
      operacion: OperacionAuditoria;
      recurso: string;
      recursoId: string;
    },
  ): Promise<void> {
    const repository = manager.getRepository(HistorialAuditoria);
    await repository.insert(registro);
  }

  async findAll(query: AuditoriaQueryDto): Promise<AuditoriaPageDto> {
    const limit = query.limit ?? 50;
    const offset = query.offset ?? 0;
    const [items, total] = await this.historialRepository.findAndCount({
      order: { fecha: "DESC", id: "DESC" },
      take: limit,
      skip: offset,
    });

    return { items, total, limit, offset };
  }
}
