import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, IsNull, Repository } from "typeorm";
import { CreateAsignacionCamaDto } from "./dto/create-asignacion-cama.dto";
import { AsignacionCama } from "./entities/asignacion-cama.entity";
import { Cama } from "../camas/entities/cama.entity";
import { EstadoCama } from "../camas/enums/estado-cama.enum";
import { EntradaListaEspera } from "../lista-espera/entities/entrada-lista-espera.entity";
import { EstadoListaEspera } from "../lista-espera/enums/estado-lista-espera.enum";
import { AuditoriaService } from "../auditoria/auditoria.service";
import { OperacionAuditoria } from "../auditoria/enums/operacion-auditoria.enum";
import { isMysqlDuplicateEntry } from "../common/database/is-mysql-duplicate-entry";
import { Aspirante } from "../aspirantes/entities/aspirante.entity";

@Injectable()
export class AsignacionesService {
  constructor(
    @InjectRepository(AsignacionCama)
    private readonly asignacionesRepository: Repository<AsignacionCama>,
    private readonly dataSource: DataSource,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  async create(
    createAsignacionDto: CreateAsignacionCamaDto,
    usuarioId: string,
  ): Promise<AsignacionCama> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const camasRepository = manager.getRepository(Cama);
        const asignacionesRepository = manager.getRepository(AsignacionCama);
        const aspirante = await manager.getRepository(Aspirante).findOne({
          where: { id: createAsignacionDto.estudianteId },
          lock: { mode: "pessimistic_write" },
        });
        if (aspirante && !aspirante.activo) {
          throw new ConflictException("No se puede asignar una cama a un aspirante dado de baja");
        }
        const cama = await camasRepository.findOne({
          where: { id: createAsignacionDto.camaId },
          lock: { mode: "pessimistic_write" },
        });

        if (!cama) {
          throw new NotFoundException(
            `No existe una cama con el identificador ${createAsignacionDto.camaId}`,
          );
        }

        const asignacionActiva = await asignacionesRepository.findOne({
          where: {
            camaId: cama.id,
            fechaFinalizacion: IsNull(),
          },
        });
        const estudianteConAsignacionActiva =
          await asignacionesRepository.findOne({
            where: {
              estudianteId: createAsignacionDto.estudianteId,
              fechaFinalizacion: IsNull(),
            },
          });

        if (
          cama.estado !== EstadoCama.DISPONIBLE ||
          asignacionActiva ||
          estudianteConAsignacionActiva
        ) {
          throw new ConflictException(
            `La cama ${cama.id} o el estudiante ya tiene una asignación activa`,
          );
        }

        const asignacion = asignacionesRepository.create({
          estudianteId: createAsignacionDto.estudianteId,
          camaId: cama.id,
          fechaAsignacion: createAsignacionDto.fechaAsignacion
            ? new Date(createAsignacionDto.fechaAsignacion)
            : new Date(),
          fechaFinalizacion: null,
        });

        const asignacionGuardada =
          await asignacionesRepository.save(asignacion);
        cama.estado = EstadoCama.OCUPADO;
        await camasRepository.save(cama);
        const entradaListaEspera = await manager
          .getRepository(EntradaListaEspera)
          .findOne({ where: { aspiranteId: asignacionGuardada.estudianteId } });
        if (entradaListaEspera) {
          entradaListaEspera.estado = EstadoListaEspera.ASIGNADO;
          await manager.getRepository(EntradaListaEspera).save(entradaListaEspera);
        }
        await this.auditoriaService.registrar(manager, {
          usuarioId,
          operacion: OperacionAuditoria.CREAR,
          recurso: "ASIGNACION_CAMA",
          recursoId: asignacionGuardada.id,
        });

        return asignacionGuardada;
      });
    } catch (error) {
      if (isMysqlDuplicateEntry(error)) {
        throw new ConflictException(
          "La cama o el estudiante ya tiene una asignación activa",
        );
      }

      throw error;
    }
  }

  async findOne(id: string): Promise<AsignacionCama> {
    const asignacion = await this.asignacionesRepository.findOne({
      where: { id },
    });

    if (!asignacion) {
      throw new NotFoundException(
        `No existe una asignación con el identificador ${id}`,
      );
    }

    return asignacion;
  }

  findAllHistory(): Promise<AsignacionCama[]> {
    return this.asignacionesRepository.find({
      order: { fechaAsignacion: "DESC" },
    });
  }

  findHistoryByBed(camaId: string): Promise<AsignacionCama[]> {
    return this.asignacionesRepository.find({
      where: { camaId },
      order: { fechaAsignacion: "DESC" },
    });
  }
}
