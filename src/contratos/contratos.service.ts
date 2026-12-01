import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, FindOptionsWhere, Not, Repository } from "typeorm";
import { CreateContratoDto } from "./dto/create-contrato.dto";
import { UpdateContratoDto } from "./dto/update-contrato.dto";
import { Contrato } from "./entities/contrato.entity";
import { EstadoContrato } from "./enums/estado-contrato.enum";
import { AuditoriaService } from "../auditoria/auditoria.service";
import { OperacionAuditoria } from "../auditoria/enums/operacion-auditoria.enum";
import { isMysqlDuplicateEntry } from "../common/database/is-mysql-duplicate-entry";

@Injectable()
export class ContratosService {
  constructor(
    @InjectRepository(Contrato)
    private readonly contratosRepository: Repository<Contrato>,
    private readonly dataSource: DataSource,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  findAll(): Promise<Contrato[]> {
    return this.contratosRepository.find({
      order: { createdAt: "DESC" },
    });
  }

  async findOne(id: string): Promise<Contrato> {
    const contrato = await this.contratosRepository.findOne({ where: { id } });

    if (!contrato) {
      throw new NotFoundException(
        `No existe un contrato con el identificador ${id}`,
      );
    }

    return contrato;
  }

  async create(
    createContratoDto: CreateContratoDto,
    usuarioId: string,
  ): Promise<Contrato> {
    this.validatePeriod(
      createContratoDto.fechaInicio,
      createContratoDto.fechaFin,
    );
    try {
      return await this.dataSource.transaction(async (manager) => {
        const contratosRepository = manager.getRepository(Contrato);
        if (createContratoDto.estado === EstadoContrato.ACTIVO) {
          await this.ensureNoOtherActiveContract(
            contratosRepository,
            createContratoDto.residenteId,
          );
        }

        const contrato = contratosRepository.create({
          residenteId: createContratoDto.residenteId,
          fechaInicio: createContratoDto.fechaInicio,
          fechaFin: createContratoDto.fechaFin ?? null,
          valorMensual: createContratoDto.valorMensual ?? null,
          estado: createContratoDto.estado,
          observaciones: createContratoDto.observaciones ?? null,
        });
        const contratoGuardado = await contratosRepository.save(contrato);
        await this.auditoriaService.registrar(manager, {
          usuarioId,
          operacion: OperacionAuditoria.CREAR,
          recurso: "CONTRATO",
          recursoId: contratoGuardado.id,
        });

        return contratoGuardado;
      });
    } catch (error) {
      if (isMysqlDuplicateEntry(error)) {
        throw new ConflictException("El residente ya tiene un contrato activo");
      }

      throw error;
    }
  }

  async update(
    id: string,
    updateContratoDto: UpdateContratoDto,
    usuarioId: string,
  ): Promise<Contrato> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const contratosRepository = manager.getRepository(Contrato);
        const contrato = await contratosRepository.findOne({
          where: { id },
          lock: { mode: "pessimistic_write" },
        });

        if (!contrato) {
          throw new NotFoundException(
            `No existe un contrato con el identificador ${id}`,
          );
        }

        const fechaInicio =
          updateContratoDto.fechaInicio ?? contrato.fechaInicio;
        const fechaFin =
          updateContratoDto.fechaFin === undefined
            ? (contrato.fechaFin ?? undefined)
            : (updateContratoDto.fechaFin ?? undefined);
        const residenteId =
          updateContratoDto.residenteId ?? contrato.residenteId;
        const estado = updateContratoDto.estado ?? contrato.estado;
        this.validatePeriod(fechaInicio, fechaFin);

        if (estado === EstadoContrato.ACTIVO) {
          await this.ensureNoOtherActiveContract(
            contratosRepository,
            residenteId,
            contrato.id,
          );
        }

        if (updateContratoDto.residenteId !== undefined)
          contrato.residenteId = updateContratoDto.residenteId;
        if (updateContratoDto.fechaInicio !== undefined)
          contrato.fechaInicio = updateContratoDto.fechaInicio;
        if (updateContratoDto.fechaFin !== undefined)
          contrato.fechaFin = updateContratoDto.fechaFin;
        if (updateContratoDto.valorMensual !== undefined)
          contrato.valorMensual = updateContratoDto.valorMensual;
        if (updateContratoDto.estado !== undefined)
          contrato.estado = updateContratoDto.estado;
        if (updateContratoDto.observaciones !== undefined)
          contrato.observaciones = updateContratoDto.observaciones;

        const contratoGuardado = await contratosRepository.save(contrato);
        await this.auditoriaService.registrar(manager, {
          usuarioId,
          operacion: OperacionAuditoria.ACTUALIZAR,
          recurso: "CONTRATO",
          recursoId: contratoGuardado.id,
        });

        return contratoGuardado;
      });
    } catch (error) {
      if (isMysqlDuplicateEntry(error)) {
        throw new ConflictException("El residente ya tiene un contrato activo");
      }

      throw error;
    }
  }

  private async ensureNoOtherActiveContract(
    repository: Repository<Contrato>,
    residenteId: string,
    excludeId?: string,
  ): Promise<void> {
    const where: FindOptionsWhere<Contrato> = {
      residenteId,
      estado: EstadoContrato.ACTIVO,
    };
    if (excludeId) {
      where.id = Not(excludeId);
    }

    const existing = await repository.findOne({ where });
    if (existing) {
      throw new ConflictException("El residente ya tiene un contrato activo");
    }
  }

  private validatePeriod(fechaInicio: string, fechaFin?: string): void {
    if (fechaFin && new Date(fechaFin) < new Date(fechaInicio)) {
      throw new BadRequestException(
        "La fecha de finalización no puede ser anterior a la fecha de inicio",
      );
    }
  }
}
