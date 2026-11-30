import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CheckInService } from './check-in.service';
import { CreateCheckOutDto } from './dto/create-check-out.dto';
import { CheckOut } from './entities/check-out.entity';
import { ElementoCheckOut } from './entities/elemento-check-out.entity';
import { EvidenciaCheckOut } from './entities/evidencia-check-out.entity';
import { EvidenciaStorageService } from './evidencia-storage.service';
import { UploadedEvidenceFile } from './interfaces/uploaded-evidence-file.interface';

type ComparacionElemento = {
  nombre: string;
  estadoInicial: string | null;
  estadoFinal: string | null;
  cantidadInicial: number | null;
  cantidadFinal: number | null;
  observacionesInicial: string | null;
  observacionesFinal: string | null;
  diferencia: string;
  tieneDiferencia: boolean;
};

@Injectable()
export class CheckOutService {
  constructor(
    @InjectRepository(CheckOut)
    private readonly checkOutRepository: Repository<CheckOut>,
    @InjectRepository(EvidenciaCheckOut)
    private readonly evidenciaRepository: Repository<EvidenciaCheckOut>,
    private readonly checkInService: CheckInService,
    private readonly evidenciaStorageService: EvidenciaStorageService,
  ) {}

  async create(dto: CreateCheckOutDto, files: UploadedEvidenceFile[] = []): Promise<CheckOut> {
    const checkIn = await this.checkInService.findOne(dto.checkInId);

    const checkOut = this.checkOutRepository.create({
      checkInId: checkIn.id,
      fechaSalida: new Date(dto.fechaSalida),
      observaciones: dto.observaciones ?? null,
      firmaSalida: dto.firmaSalida ?? null,
      elementos: dto.elementos.map(
        (elemento) =>
          ({
            nombre: elemento.nombre,
            estado: elemento.estado,
            cantidad: elemento.cantidad ?? 1,
            observaciones: elemento.observaciones ?? null,
          }) as ElementoCheckOut,
      ),
      evidencias: [],
    });

    const saved = await this.checkOutRepository.save(checkOut);

    if (files.length > 0) {
      await this.addEvidencias(saved.id, files);
    }

    return this.findOne(saved.id);
  }

  async findOne(id: string): Promise<CheckOut> {
    const checkOut = await this.checkOutRepository.findOne({
      where: { id },
      relations: { elementos: true, evidencias: true },
      order: { elementos: { createdAt: 'ASC' }, evidencias: { createdAt: 'ASC' } },
    });

    if (!checkOut) {
      throw new NotFoundException(`No existe un registro de check-out con el identificador ${id}`);
    }

    return checkOut;
  }

  async getComparacion(id: string) {
    const checkOut = await this.findOne(id);
    const checkIn = await this.checkInService.findOne(checkOut.checkInId);

    const iniciales = [...(checkIn.elementos ?? [])];
    const finales = [...(checkOut.elementos ?? [])];
    const usados = new Set<number>();
    const comparaciones: ComparacionElemento[] = [];

    for (const inicial of iniciales) {
      const indexFinal = finales.findIndex(
        (final, idx) => !usados.has(idx) && this.normalize(final.nombre) === this.normalize(inicial.nombre),
      );
      const final = indexFinal >= 0 ? finales[indexFinal] : undefined;
      if (indexFinal >= 0) usados.add(indexFinal);

      comparaciones.push(this.buildComparacion(inicial.nombre, inicial.estado, final?.estado ?? null, inicial.cantidad, final?.cantidad ?? null, inicial.observaciones, final?.observaciones ?? null));
    }

    for (let i = 0; i < finales.length; i += 1) {
      if (usados.has(i)) continue;
      const final = finales[i];
      comparaciones.push(this.buildComparacion(final.nombre, null, final.estado, null, final.cantidad, null, final.observaciones));
    }

    return {
      checkOutId: checkOut.id,
      checkInId: checkIn.id,
      checkIn,
      checkOut,
      elementos: comparaciones,
      diferencias: comparaciones.filter((item) => item.tieneDiferencia),
    };
  }

  async addEvidencias(checkOutId: string, files: UploadedEvidenceFile[] = []): Promise<EvidenciaCheckOut[]> {
    await this.findOne(checkOutId);

    if (!files.length) {
      throw new BadRequestException('Debe adjuntar al menos una fotografía de evidencia');
    }

    const evidenciasToSave: EvidenciaCheckOut[] = [];
    for (const file of files) {
      const stored = await this.evidenciaStorageService.storeFile(checkOutId, file);
      evidenciasToSave.push(
        this.evidenciaRepository.create({
          checkOutId,
          url: stored.url,
          nombreArchivo: stored.nombreArchivo,
          mimeType: stored.mimeType,
          tamanoBytes: stored.tamanoBytes,
          descripcion: null,
        }),
      );
    }

    return this.evidenciaRepository.save(evidenciasToSave);
  }

  private buildComparacion(
    nombre: string,
    estadoInicial: string | null,
    estadoFinal: string | null,
    cantidadInicial: number | null,
    cantidadFinal: number | null,
    observacionesInicial: string | null,
    observacionesFinal: string | null,
  ): ComparacionElemento {
    const diferencias: string[] = [];
    if (estadoInicial !== estadoFinal) diferencias.push(`Estado: ${estadoInicial ?? 'sin registro'} -> ${estadoFinal ?? 'sin registro'}`);
    if (cantidadInicial !== cantidadFinal) diferencias.push(`Cantidad: ${cantidadInicial ?? 'sin registro'} -> ${cantidadFinal ?? 'sin registro'}`);
    if ((observacionesInicial ?? '') !== (observacionesFinal ?? '')) diferencias.push('Observaciones cambiaron');
    return {
      nombre,
      estadoInicial,
      estadoFinal,
      cantidadInicial,
      cantidadFinal,
      observacionesInicial,
      observacionesFinal,
      diferencia: diferencias.length > 0 ? diferencias.join('; ') : 'Sin diferencia',
      tieneDiferencia: diferencias.length > 0,
    };
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }
}
