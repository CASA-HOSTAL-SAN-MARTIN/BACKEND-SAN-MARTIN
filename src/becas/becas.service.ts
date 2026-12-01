import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateBecaDto } from './dto/create-beca.dto';
import { UpdateBecaDto } from './dto/update-beca.dto';
import { Beca } from './entities/beca.entity';

@Injectable()
export class BecasService {
  constructor(
    @InjectRepository(Beca)
    private readonly becasRepository: Repository<Beca>,
  ) {}

  async create(createBecaDto: CreateBecaDto): Promise<Beca> {
    const beca = this.becasRepository.create(createBecaDto);
    return this.becasRepository.save(beca);
  }

  findAll(): Promise<Beca[]> {
    return this.becasRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Beca> {
    const beca = await this.becasRepository.findOne({ where: { id } });

    if (!beca) {
      throw new NotFoundException(
        `No existe una beca con el identificador ${id}`,
      );
    }

    return beca;
  }

  async update(id: string, updateBecaDto: UpdateBecaDto): Promise<Beca> {
    const beca = await this.findOne(id);

    if (updateBecaDto.residenteId !== undefined)
      beca.residenteId = updateBecaDto.residenteId;
    if (updateBecaDto.tipoBeca !== undefined)
      beca.tipoBeca = updateBecaDto.tipoBeca;
    if (updateBecaDto.montoMensual !== undefined)
      beca.montoMensual = updateBecaDto.montoMensual;
    if (updateBecaDto.entidadFinanciadora !== undefined) {
      beca.entidadFinanciadora = updateBecaDto.entidadFinanciadora;
    }

    return this.becasRepository.save(beca);
  }
}
