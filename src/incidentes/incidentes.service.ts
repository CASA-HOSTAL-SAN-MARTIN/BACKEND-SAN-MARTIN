import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { UploadedEvidenceFile } from '../inventario/interfaces/uploaded-evidence-file.interface';
import { CreateIncidenteDto } from './dto/create-incidente.dto';
import { Incidente } from './entities/incidente.entity';
import { ImplicadoIncidente } from './entities/implicado-incidente.entity';
import { MovimientoIncidente } from './entities/movimiento-incidente.entity';
import { IncidenteEvidenceStorageService } from './incidente-evidence-storage.service';

@Injectable()
export class IncidentesService {
  constructor(
    @InjectRepository(Incidente)
    private readonly incidentesRepository: Repository<Incidente>,
    @InjectRepository(ImplicadoIncidente)
    private readonly implicadosRepository: Repository<ImplicadoIncidente>,
    @InjectRepository(MovimientoIncidente)
    private readonly movimientosRepository: Repository<MovimientoIncidente>,
    private readonly evidenceStorage: IncidenteEvidenceStorageService,
  ) {}

  findAll(filters: { categoria?: string; gravedad?: string; estado?: string } = {}): Promise<Incidente[]> {
    const where: FindOptionsWhere<Incidente> = {};
    if (filters.categoria) where.categoria = filters.categoria;
    if (filters.gravedad) where.gravedad = filters.gravedad;
    if (filters.estado) where.estado = filters.estado;
    return this.incidentesRepository.find({
      where,
      relations: { implicados: true, historial: true },
      order: {
        createdAt: 'DESC',
        implicados: { createdAt: 'ASC' },
        historial: { fecha: 'ASC' },
      },
    });
  }

  async findOne(id: string): Promise<Incidente> {
    const incidente = await this.incidentesRepository.findOne({
      where: { id },
      relations: { implicados: true, historial: true },
      order: { implicados: { createdAt: 'ASC' }, historial: { fecha: 'ASC' } },
    });
    if (!incidente) throw new NotFoundException(`No existe el incidente ${id}`);
    return incidente;
  }

  findByResident(residenteId: string): Promise<Incidente[]> {
    return this.incidentesRepository
      .createQueryBuilder('incidente')
      .leftJoinAndSelect('incidente.implicados', 'implicado')
      .leftJoinAndSelect('incidente.historial', 'historial')
      .where('implicado.numeroDocumento = :residenteId', { residenteId })
      .andWhere('implicado.rol = :residentRole', { residentRole: 'residente' })
      .orderBy('incidente.createdAt', 'DESC')
      .addOrderBy('implicado.createdAt', 'ASC')
      .addOrderBy('historial.fecha', 'ASC')
      .getMany();
  }

  async create(dto: CreateIncidenteDto, file?: UploadedEvidenceFile): Promise<Incidente> {
    if (file) this.evidenceStorage.validate(file);
    const incidente = this.incidentesRepository.create({
      categoria: dto.categoria,
      gravedad: dto.gravedad,
      fecha: dto.fecha,
      hora: dto.hora ?? null,
      lugar: dto.lugar,
      descripcion: dto.descripcion,
      sancion: dto.sancion ?? null,
      evidenciaNombre: dto.evidenciaNombre ?? file?.originalname ?? null,
      evidenciaUrl: null,
      reportadoPor: dto.reportadoPor ?? null,
      estado: 'registrado',
      implicados: dto.implicados.map((implicado) => this.implicadosRepository.create(implicado)),
      historial: [
        this.movimientosRepository.create({
          estado: 'registrado',
          fecha: new Date(),
          detalle: 'Incidente registrado',
          responsable: dto.reportadoPor ?? null,
        }),
      ],
    });
    const saved = await this.incidentesRepository.save(incidente);
    if (file) {
      const evidence = await this.evidenceStorage.store(saved.id, file);
      saved.evidenciaNombre = evidence.nombre;
      saved.evidenciaUrl = evidence.url;
      await this.incidentesRepository.save(saved);
    }
    return this.findOne(saved.id);
  }
}
