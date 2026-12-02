import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCheckInDto } from './dto/create-check-in.dto';
import { CreateEvidenciasDto } from './dto/create-evidencias.dto';
import { CheckIn } from './entities/check-in.entity';
import { ElementoInventario } from './entities/elemento-inventario.entity';
import { EvidenciaCheckIn } from './entities/evidencia-check-in.entity';
import { EvidenciaStorageService } from './evidencia-storage.service';
import { UploadedEvidenceFile } from './interfaces/uploaded-evidence-file.interface';

@Injectable()
export class CheckInService {
  constructor(
    @InjectRepository(CheckIn)
    private readonly checkInRepository: Repository<CheckIn>,
    @InjectRepository(EvidenciaCheckIn)
    private readonly evidenciaRepository: Repository<EvidenciaCheckIn>,
    private readonly evidenciaStorageService: EvidenciaStorageService,
  ) {}

  async create(createCheckInDto: CreateCheckInDto): Promise<CheckIn> {
    const habitacionId = createCheckInDto.habitacionId ?? createCheckInDto.habitacion;
    const elementos = createCheckInDto.elementos ?? createCheckInDto.items;
    if (!habitacionId) {
      throw new BadRequestException('Debe indicar habitacion o habitacionId');
    }
    if (!elementos?.length) {
      throw new BadRequestException('Debe indicar elementos o items del inventario');
    }
    const normalizedElements = elementos.map((elemento) => ({
      ...elemento,
      nombre: elemento.elemento ?? elemento.nombre,
    }));
    if (normalizedElements.some((elemento) => !elemento.nombre?.trim() || !elemento.estado?.trim())) {
      throw new BadRequestException('Cada elemento del inventario debe indicar nombre y estado');
    }

    const checkInData = {
      estudianteId: createCheckInDto.estudianteId,
      habitacionId,
      fechaIngreso: new Date(createCheckInDto.fechaIngreso),
      observaciones: createCheckInDto.observacionesGenerales ?? createCheckInDto.observaciones ?? null,
      elementos: normalizedElements.map(
        (elemento) =>
          ({
            ...(elemento.ambiente !== undefined ? { ambiente: elemento.ambiente } : {}),
            nombre: elemento.nombre!,
            estado: elemento.estado,
            cantidad: elemento.cantidad ?? 1,
            observaciones: elemento.observacion ?? elemento.observaciones ?? null,
          }) as ElementoInventario,
      ),
      evidencias: [],
      ...(createCheckInDto.camaId !== undefined ? { camaId: createCheckInDto.camaId } : {}),
      ...(createCheckInDto.firma !== undefined ? { firma: createCheckInDto.firma } : {}),
      ...(createCheckInDto.creadoPor !== undefined ? { creadoPor: createCheckInDto.creadoPor } : {}),
    };
    const checkIn = this.checkInRepository.create(checkInData);

    return this.toFrontendContract(await this.checkInRepository.save(checkIn));
  }

  async findAll(): Promise<CheckIn[]> {
    const records = await this.checkInRepository.find({
      relations: { elementos: true, evidencias: true },
      order: {
        createdAt: 'DESC',
        elementos: { createdAt: 'ASC' },
        evidencias: { createdAt: 'ASC' },
      },
    });
    return records.map((record) => this.toFrontendContract(record));
  }

  async findOne(id: string): Promise<CheckIn> {
    const checkIn = await this.checkInRepository.findOne({
      where: { id },
      relations: {
        elementos: true,
        evidencias: true,
      },
      order: {
        elementos: { createdAt: 'ASC' },
        evidencias: { createdAt: 'ASC' },
      },
    });

    if (!checkIn) {
      throw new NotFoundException(`No existe un registro de check-in con el identificador ${id}`);
    }

    return this.toFrontendContract(checkIn);
  }

  async addEvidencias(
    checkInId: string,
    dto: CreateEvidenciasDto,
    files: UploadedEvidenceFile[] = [],
  ): Promise<EvidenciaCheckIn[]> {
    const checkIn = await this.findOne(checkInId);

    const hasFiles = files.length > 0;
    const hasSingleUrl = Boolean(dto.url);
    const hasUrlList = Boolean(dto.evidencias && dto.evidencias.length > 0);

    if (!hasFiles && !hasSingleUrl && !hasUrlList) {
      throw new BadRequestException(
        'Debe adjuntar al menos una fotografía o una URL de evidencia',
      );
    }

    const validElementIds = new Set((checkIn.elementos ?? []).map((elemento) => elemento.id));
    this.assertValidElementoId(checkInId, validElementIds, dto.elementoId);

    const evidenciasToSave: EvidenciaCheckIn[] = [];

    for (const file of files) {
      const stored = await this.evidenciaStorageService.storeFile(checkInId, file);
      evidenciasToSave.push(
        this.evidenciaRepository.create({
          checkInId,
          elementoId: dto.elementoId ?? null,
          url: stored.url,
          nombreArchivo: stored.nombreArchivo,
          mimeType: stored.mimeType,
          tamanoBytes: stored.tamanoBytes,
          descripcion: dto.descripcion ?? null,
        }),
      );
    }

    if (dto.url) {
      evidenciasToSave.push(
        this.evidenciaRepository.create({
          checkInId,
          elementoId: dto.elementoId ?? null,
          url: dto.url,
          nombreArchivo: this.extractFileNameFromUrl(dto.url),
          mimeType: null,
          tamanoBytes: null,
          descripcion: dto.descripcion ?? null,
        }),
      );
    }

    if (dto.evidencias?.length) {
      for (const item of dto.evidencias) {
        const targetElementoId = item.elementoId ?? dto.elementoId;
        this.assertValidElementoId(checkInId, validElementIds, targetElementoId);

        evidenciasToSave.push(
          this.evidenciaRepository.create({
            checkInId,
            elementoId: targetElementoId ?? null,
            url: item.url,
            nombreArchivo: this.extractFileNameFromUrl(item.url),
            mimeType: null,
            tamanoBytes: null,
            descripcion: item.descripcion ?? dto.descripcion ?? null,
          }),
        );
      }
    }

    return this.evidenciaRepository.save(evidenciasToSave);
  }

  private assertValidElementoId(
    checkInId: string,
    validElementIds: Set<string>,
    elementoId?: string,
  ): void {
    if (elementoId && !validElementIds.has(elementoId)) {
      throw new BadRequestException(
        `El elemento ${elementoId} no pertenece al registro de check-in ${checkInId}`,
      );
    }
  }

  private extractFileNameFromUrl(url: string): string | null {
    try {
      const pathname = new URL(url).pathname;
      const lastSegment = pathname.split('/').filter(Boolean).pop();
      return lastSegment ? lastSegment.slice(0, 255) : null;
    } catch {
      return null;
    }
  }

  private toFrontendContract(checkIn: CheckIn): CheckIn {
    checkIn.habitacion = checkIn.habitacionId;
    checkIn.observacionesGenerales = checkIn.observaciones;
    checkIn.fechaRegistro = checkIn.createdAt;
    checkIn.items = (checkIn.elementos ?? []).map((item) => ({
      id: item.id,
      ambiente: item.ambiente,
      elemento: item.nombre,
      estado: item.estado,
      observacion: item.observaciones,
    }));
    return checkIn;
  }
}
