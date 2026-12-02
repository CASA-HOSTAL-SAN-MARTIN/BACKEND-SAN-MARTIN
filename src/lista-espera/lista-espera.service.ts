import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Aspirante } from '../aspirantes/entities/aspirante.entity';
import { CreateEntradaListaEsperaDto } from './dto/create-entrada-lista-espera.dto';
import { UpdateEntradaListaEsperaDto } from './dto/update-entrada-lista-espera.dto';
import { EntradaListaEspera } from './entities/entrada-lista-espera.entity';

@Injectable()
export class ListaEsperaService {
  constructor(
    @InjectRepository(EntradaListaEspera)
    private readonly listaEsperaRepository: Repository<EntradaListaEspera>,
    @InjectRepository(Aspirante)
    private readonly aspirantesRepository: Repository<Aspirante>,
  ) {}

  async findAll(): Promise<EntradaListaEspera[]> {
    const entries = await this.listaEsperaRepository.find({
      order: { createdAt: 'ASC' },
    });
    if (entries.length === 0) return entries;

    const aspirantes = await this.aspirantesRepository.findBy({
      id: In(entries.map(({ aspiranteId }) => aspiranteId)),
    });
    const aspirantesById = new Map(
      aspirantes.map((aspirante) => [aspirante.id, aspirante]),
    );

    return entries.map((entry) => {
      const aspirante = aspirantesById.get(entry.aspiranteId);
      if (!aspirante) return entry;
      return {
        ...entry,
        aspirante: {
          nombreCompleto: aspirante.nombreCompleto,
          numDoc: aspirante.numDoc,
          programa: aspirante.programa,
          promedio: aspirante.promedio,
          edad: aspirante.edad,
        },
      };
    });
  }

  async findOne(id: string): Promise<EntradaListaEspera> {
    const entry = await this.listaEsperaRepository.findOne({
      where: { id },
    });

    if (!entry) {
      throw new NotFoundException(
        `No existe una entrada de lista de espera con el identificador ${id}`,
      );
    }

    return entry;
  }

  async create(
    createEntradaDto: CreateEntradaListaEsperaDto,
  ): Promise<EntradaListaEspera> {
    const existingEntry = await this.listaEsperaRepository.findOne({
      where: { aspiranteId: createEntradaDto.aspiranteId },
    });

    if (existingEntry) {
      throw new ConflictException('El aspirante ya pertenece a la lista de espera');
    }

    const entry = this.listaEsperaRepository.create({
      aspiranteId: createEntradaDto.aspiranteId,
    });
    return this.listaEsperaRepository.save(entry);
  }

  async update(
    id: string,
    updateEntradaDto: UpdateEntradaListaEsperaDto,
  ): Promise<EntradaListaEspera> {
    const entry = await this.findOne(id);

    entry.estado = updateEntradaDto.estado;
    return this.listaEsperaRepository.save(entry);
  }
}
