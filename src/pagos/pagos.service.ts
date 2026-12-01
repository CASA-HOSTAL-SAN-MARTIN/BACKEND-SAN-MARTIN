import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ConflictException } from "@nestjs/common";
import { DataSource, FindOptionsWhere, Repository } from "typeorm";
import { CreateDepositoDto } from "./dto/create-deposito.dto";
import { CreatePagoDto } from "./dto/create-pago.dto";
import { Pago } from "./entities/pago.entity";
import { MetodoPago } from "./enums/metodo-pago.enum";
import { TipoPago } from "./enums/tipo-pago.enum";
import { AuditoriaService } from "../auditoria/auditoria.service";
import { OperacionAuditoria } from "../auditoria/enums/operacion-auditoria.enum";
import { isMysqlDuplicateEntry } from "../common/database/is-mysql-duplicate-entry";

@Injectable()
export class PagosService {
  constructor(
    @InjectRepository(Pago)
    private readonly pagosRepository: Repository<Pago>,
    private readonly dataSource: DataSource,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  async createPago(
    createPagoDto: CreatePagoDto,
    usuarioId: string,
  ): Promise<Pago> {
    const metodoPago = createPagoDto.metodoPago ?? MetodoPago.TRANSFERENCIA;

    try {
      return await this.dataSource.transaction(async (manager) => {
        const pagosRepository = manager.getRepository(Pago);
        await this.ensureReferenceIsUnique(
          pagosRepository,
          metodoPago,
          createPagoDto.referencia,
        );
        const pago = pagosRepository.create({
          residenteId: createPagoDto.residenteId,
          tipo: TipoPago.MENSUALIDAD,
          monto: createPagoDto.monto,
          fechaPago: createPagoDto.fechaPago,
          metodoPago,
          referencia: createPagoDto.referencia ?? null,
          observaciones: createPagoDto.observaciones ?? null,
        });
        const pagoGuardado = await pagosRepository.save(pago);
        await this.auditoriaService.registrar(manager, {
          usuarioId,
          operacion: OperacionAuditoria.CREAR,
          recurso: "PAGO",
          recursoId: pagoGuardado.id,
        });

        return pagoGuardado;
      });
    } catch (error) {
      if (isMysqlDuplicateEntry(error)) {
        throw new ConflictException("La referencia de pago ya está registrada");
      }

      throw error;
    }
  }

  async createDeposito(
    createDepositoDto: CreateDepositoDto,
    usuarioId: string,
  ): Promise<Pago> {
    const fechaPago =
      createDepositoDto.fechaPago ?? new Date().toISOString().slice(0, 10);
    const metodoPago = createDepositoDto.metodoPago ?? MetodoPago.TRANSFERENCIA;

    try {
      return await this.dataSource.transaction(async (manager) => {
        const pagosRepository = manager.getRepository(Pago);
        await this.ensureReferenceIsUnique(
          pagosRepository,
          metodoPago,
          createDepositoDto.referencia,
        );
        const deposito = pagosRepository.create({
          residenteId: createDepositoDto.residenteId,
          tipo: TipoPago.DEPOSITO,
          monto: createDepositoDto.monto,
          fechaPago,
          metodoPago,
          referencia: createDepositoDto.referencia ?? null,
          observaciones: createDepositoDto.observaciones ?? null,
        });
        const depositoGuardado = await pagosRepository.save(deposito);
        await this.auditoriaService.registrar(manager, {
          usuarioId,
          operacion: OperacionAuditoria.CREAR,
          recurso: "PAGO",
          recursoId: depositoGuardado.id,
        });

        return depositoGuardado;
      });
    } catch (error) {
      if (isMysqlDuplicateEntry(error)) {
        throw new ConflictException("La referencia de pago ya está registrada");
      }

      throw error;
    }
  }

  findAll(filters?: {
    residenteId?: string;
    tipo?: TipoPago;
  }): Promise<Pago[]> {
    const where: FindOptionsWhere<Pago> = {};
    if (filters?.residenteId) {
      where.residenteId = filters.residenteId;
    }
    if (filters?.tipo) {
      where.tipo = filters.tipo;
    }

    return this.pagosRepository.find({
      where,
      order: { fechaPago: "DESC", createdAt: "DESC" },
    });
  }

  async findOne(id: string): Promise<Pago> {
    const pago = await this.pagosRepository.findOne({ where: { id } });

    if (!pago) {
      throw new NotFoundException(
        `No existe un registro de pago con el identificador ${id}`,
      );
    }

    return pago;
  }

  findByResidente(residenteId: string, tipo?: TipoPago): Promise<Pago[]> {
    const where: FindOptionsWhere<Pago> = { residenteId };
    if (tipo) {
      where.tipo = tipo;
    }

    return this.pagosRepository.find({
      where,
      order: { fechaPago: "DESC", createdAt: "DESC" },
    });
  }

  private async ensureReferenceIsUnique(
    repository: Repository<Pago>,
    metodoPago: MetodoPago,
    referencia?: string,
  ): Promise<void> {
    if (!referencia) {
      return;
    }

    const existing = await repository.findOne({
      where: { metodoPago, referencia },
    });
    if (existing) {
      throw new ConflictException("La referencia de pago ya está registrada");
    }
  }
}
