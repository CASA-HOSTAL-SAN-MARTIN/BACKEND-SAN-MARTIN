import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { CreateBecaDto } from './dto/create-beca.dto';
import { UpdateBecaDto } from './dto/update-beca.dto';
import { Beca } from './entities/beca.entity';
import { MovimientoBeca } from './entities/movimiento-beca.entity';

@Injectable()
export class BecasService {
  constructor(
    @InjectRepository(Beca)
    private readonly becasRepository: Repository<Beca>,
    @InjectRepository(MovimientoBeca)
    private readonly movimientosRepository: Repository<MovimientoBeca>,
  ) {}

  findAll(filters: { estado?: string; numeroDocumento?: string } = {}): Promise<Beca[]> {
    const where: FindOptionsWhere<Beca> = {};
    if (filters.estado) where.estado = filters.estado;
    if (filters.numeroDocumento) where.numeroDocumento = filters.numeroDocumento;
    return this.becasRepository.find({
      where,
      relations: { historial: true },
      order: { createdAt: 'DESC', historial: { fecha: 'ASC' } },
    });
  }

  async findOne(id: string): Promise<Beca> {
    const beca = await this.becasRepository.findOne({
      where: { id },
      relations: { historial: true },
      order: { historial: { fecha: 'ASC' } },
    });
    if (!beca) throw new NotFoundException(`No existe la beca ${id}`);
    return beca;
  }

  async create(dto: CreateBecaDto): Promise<Beca> {
    const hasExtendedStudentData = Boolean(
      dto.estudianteNombre?.trim()
      && dto.numeroDocumento?.trim()
      && dto.entidadOtorgante?.trim()
      && dto.fechaInicio,
    );
    const hasLegacyData = Boolean(dto.residenteId?.trim() && dto.entidadFinanciadora?.trim());
    if (!hasExtendedStudentData && !hasLegacyData) {
      throw new BadRequestException(
        'Indica los datos completos del estudiante y la entidad otorgante, o el residente y la entidad financiadora.',
      );
    }

    const estudianteNombre = dto.estudianteNombre?.trim() ?? null;
    const entidad = dto.entidadOtorgante?.trim() ?? dto.entidadFinanciadora!.trim();
    const beca = this.becasRepository.create({
      ...dto,
      residenteId: dto.residenteId ?? dto.estudianteId ?? null,
      estudianteId: dto.estudianteId ?? dto.residenteId ?? null,
      estudianteNombre,
      numeroDocumento: dto.numeroDocumento?.trim() ?? null,
      entidadFinanciadora: dto.entidadFinanciadora?.trim() ?? entidad,
      entidadOtorgante: entidad,
      fechaInicio: dto.fechaInicio ?? null,
      fechaFin: dto.fechaFin ?? null,
      porcentajeCobertura: dto.porcentajeCobertura ?? null,
      programaAcademico: dto.programaAcademico ?? null,
      universidad: dto.universidad ?? null,
      observaciones: dto.observaciones ?? null,
      estado: 'pendiente',
      registradoPor: null,
      historial: [
        this.movimientosRepository.create({
          tipo: 'registro',
          fecha: new Date(),
          detalle: `Beca registrada para ${estudianteNombre ?? dto.residenteId}`,
          responsable: null,
        }),
      ],
    });
    return this.becasRepository.save(beca);
  }

  async update(id: string, dto: UpdateBecaDto): Promise<Beca> {
    const beca = await this.findOne(id);
    const previousState = beca.estado;
    const nextState = dto.estado ?? previousState;
    if (nextState !== previousState) {
      const allowedTransitions: Record<string, string[]> = {
        pendiente: ['girada'],
        girada: ['conciliada'],
        conciliada: [],
      };
      if (!allowedTransitions[previousState]?.includes(nextState)) {
        throw new ConflictException(`No se puede cambiar una beca de ${previousState} a ${nextState}.`);
      }
      this.assertActionFields(dto, nextState);
    }

    if (dto.residenteId !== undefined && dto.estudianteId === undefined) {
      beca.estudianteId = dto.residenteId;
    }
    if (dto.estudianteId !== undefined && dto.residenteId === undefined) {
      beca.residenteId = dto.estudianteId;
    }
    if (dto.entidadFinanciadora !== undefined && dto.entidadOtorgante === undefined) {
      beca.entidadOtorgante = dto.entidadFinanciadora;
    }
    if (dto.entidadOtorgante !== undefined && dto.entidadFinanciadora === undefined) {
      beca.entidadFinanciadora = dto.entidadOtorgante;
    }

    Object.assign(beca, dto);
    if (nextState !== previousState) {
      const isGiro = nextState === 'girada';
      beca.historial = [
        ...(beca.historial ?? []),
        this.movimientosRepository.create({
          tipo: isGiro ? 'giro' : 'conciliacion',
          fecha: new Date(isGiro ? dto.fechaGiro! : dto.fechaConciliacion!),
          detalle: isGiro
            ? `Giro registrado por ${dto.referenciaGiro}`
            : `Conciliación registrada con referencia ${dto.referenciaExtracto}`,
          responsable: dto.conciliadoPor ?? null,
        }),
      ];
    }
    return this.becasRepository.save(beca);
  }

  private assertActionFields(dto: UpdateBecaDto, nextState: string): void {
    if (nextState === 'girada' && (!dto.fechaGiro || !dto.valorGirado || !dto.referenciaGiro)) {
      throw new ConflictException('Para registrar el giro debe indicar fecha, valor y referencia.');
    }
    if (
      nextState === 'conciliada'
      && (!dto.fechaConciliacion || !dto.referenciaExtracto || !dto.valorConciliado)
    ) {
      throw new ConflictException('Para conciliar la beca debe indicar fecha, referencia y valor.');
    }
  }
}
