import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Habitacion } from '../camas/entities/habitacion.entity';
import { CreateReporteDanoDto } from './dto/create-reporte-dano.dto';
import { ReporteDano } from './entities/reporte-dano.entity';

@Injectable()
export class ReportesDanosService {
  constructor(
    @InjectRepository(ReporteDano)
    private readonly reportesRepository: Repository<ReporteDano>,
    @InjectRepository(Habitacion)
    private readonly habitacionesRepository: Repository<Habitacion>,
  ) {}

  async create(
    createReporteDanoDto: CreateReporteDanoDto,
  ): Promise<ReporteDano> {
    const habitacion = await this.habitacionesRepository.findOne({
      where: { id: createReporteDanoDto.habitacionId },
    });

    if (!habitacion) {
      throw new NotFoundException(
        `No existe una habitación con el identificador ${createReporteDanoDto.habitacionId}`,
      );
    }

    const reporte = this.reportesRepository.create({
      habitacion,
      descripcion: createReporteDanoDto.descripcion,
    });

    return this.reportesRepository.save(reporte);
  }

  findAll(): Promise<ReporteDano[]> {
    return this.reportesRepository.find({
      relations: { habitacion: true },
      order: { fechaReporte: 'DESC' },
    });
  }

  async findOne(id: string): Promise<ReporteDano> {
    const reporte = await this.reportesRepository.findOne({
      where: { id },
      relations: { habitacion: true },
    });

    if (!reporte) {
      throw new NotFoundException(
        `No existe un reporte de daño con el identificador ${id}`,
      );
    }

    return reporte;
  }
}
