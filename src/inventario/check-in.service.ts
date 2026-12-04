import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Aspirante } from '../aspirantes/entities/aspirante.entity';
import { CreateCheckInDto } from './dto/create-check-in.dto';
import { CreateEvidenciasDto } from './dto/create-evidencias.dto';
import { CheckIn } from './entities/check-in.entity';
import { ElementoInventario } from './entities/elemento-inventario.entity';
import { EvidenciaCheckIn } from './entities/evidencia-check-in.entity';
import { EvidenciaStorageService } from './evidencia-storage.service';
import { UploadedEvidenceFile } from './interfaces/uploaded-evidence-file.interface';

@Injectable()
export class CheckInService implements OnModuleInit {
  private readonly logger = new Logger(CheckInService.name);

  constructor(
    @InjectRepository(CheckIn)
    private readonly checkInRepository: Repository<CheckIn>,
    @InjectRepository(EvidenciaCheckIn)
    private readonly evidenciaRepository: Repository<EvidenciaCheckIn>,
    private readonly evidenciaStorageService: EvidenciaStorageService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureEstudianteColumns();
  }

  private async ensureEstudianteColumns(): Promise<void> {
    // El proyecto usa synchronize:false y no tiene migraciones; agregamos las columnas de forma idempotente.
    const repository = this.checkInRepository as unknown as { query?: (sql: string) => Promise<unknown> };
    if (typeof repository.query !== 'function') return;

    try {
      const existing = (await repository.query(
        `SELECT COLUMN_NAME FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'check_ins'
           AND COLUMN_NAME IN ('estudiante_nombre', 'estudiante_documento', 'estudiante_programa')`,
      )) as Array<{ COLUMN_NAME?: string }>;
      const names = new Set((existing ?? []).map((row) => row.COLUMN_NAME));

      if (!names.has('estudiante_nombre')) {
        await repository.query('ALTER TABLE check_ins ADD COLUMN estudiante_nombre varchar(200) NULL');
      }
      if (!names.has('estudiante_documento')) {
        await repository.query('ALTER TABLE check_ins ADD COLUMN estudiante_documento varchar(50) NULL');
      }
      if (!names.has('estudiante_programa')) {
        await repository.query('ALTER TABLE check_ins ADD COLUMN estudiante_programa varchar(200) NULL');
      }
    } catch (error) {
      this.logger.warn(`No se pudieron verificar las columnas de estudiante en check_ins: ${String(error)}`);
    }
  }

  private async findEstudiante(identifier?: string | null): Promise<Aspirante | null> {
    const value = identifier?.trim();
    if (!value) return null;

    try {
      const manager = this.checkInRepository.manager as unknown as {
        getRepository?: (entity: typeof Aspirante) => Repository<Aspirante>;
      };
      if (!manager || typeof manager.getRepository !== 'function') return null;
      const repository = manager.getRepository(Aspirante);
      return (
        (await repository.findOne({ where: { id: value } })) ??
        (await repository.findOne({ where: { numDoc: value } }))
      );
    } catch {
      return null;
    }
  }

  private async enrichWithEstudiante(checkIn: CheckIn): Promise<CheckIn> {
    if (checkIn.estudianteNombre && checkIn.estudianteDocumento) return checkIn;

    const estudiante = await this.findEstudiante(checkIn.estudianteId);
    if (estudiante) {
      checkIn.estudianteNombre = estudiante.nombreCompleto;
      checkIn.estudianteDocumento = estudiante.numDoc;
      checkIn.estudiantePrograma = estudiante.programa;
    }
    return checkIn;
  }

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

    const estudiante = await this.findEstudiante(createCheckInDto.estudianteId);
    const checkInData = {
      estudianteId: createCheckInDto.estudianteId,
      ...(estudiante
        ? {
            estudianteNombre: estudiante.nombreCompleto,
            estudianteDocumento: estudiante.numDoc,
            estudiantePrograma: estudiante.programa,
          }
        : {}),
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
    const saved = await this.checkInRepository.save(checkIn);

    return this.toFrontendContract(await this.enrichWithEstudiante(saved));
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
    const enriched = await Promise.all(records.map((record) => this.enrichWithEstudiante(record)));
    return enriched.map((record) => this.toFrontendContract(record));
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

    return this.toFrontendContract(await this.enrichWithEstudiante(checkIn));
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
