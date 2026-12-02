import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import type { DeepPartial } from 'typeorm';
import { CreateBecaDto } from '../../src/becas/dto/create-beca.dto';
import { UpdateBecaDto } from '../../src/becas/dto/update-beca.dto';
import { Beca } from '../../src/becas/entities/beca.entity';
import { MovimientoBeca } from '../../src/becas/entities/movimiento-beca.entity';
import { BecasService } from '../../src/becas/becas.service';

describe('BecasService', () => {
  let service: BecasService;
  let repository: jest.Mocked<
    Pick<Repository<Beca>, 'create' | 'find' | 'findOne' | 'save'>
  >;
  let movimientosRepository: Pick<Repository<MovimientoBeca>, 'create'>;

  const dto: CreateBecaDto = {
    residenteId: 'resident-1',
    tipoBeca: 'Beca de alojamiento',
    montoMensual: 350000.5,
    entidadFinanciadora: 'Universidad del Otún',
  };

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };
    movimientosRepository = {
      create: jest.fn((value: DeepPartial<MovimientoBeca>) => value as MovimientoBeca),
    } as unknown as Pick<Repository<MovimientoBeca>, 'create'>;
    service = new BecasService(
      repository as unknown as Repository<Beca>,
      movimientosRepository as unknown as Repository<MovimientoBeca>,
    );
  });

  it('creates a scholarship using the supplied fields', async () => {
    const beca = { id: 'beca-1', ...dto } as Beca;
    repository.create.mockReturnValue(beca);
    repository.save.mockResolvedValue(beca);

    await expect(service.create(dto)).resolves.toEqual(beca);
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        residenteId: dto.residenteId,
        estudianteId: dto.residenteId,
        entidadFinanciadora: dto.entidadFinanciadora,
        entidadOtorgante: dto.entidadFinanciadora,
        estado: 'pendiente',
      }),
    );
    expect(repository.save).toHaveBeenCalledWith(beca);
  });

  it('returns scholarships ordered by creation date', async () => {
    const becas = [{ id: 'beca-1' } as Beca];
    repository.find.mockResolvedValue(becas);

    await expect(service.findAll()).resolves.toEqual(becas);
    expect(repository.find).toHaveBeenCalledWith({
      where: {},
      relations: { historial: true },
      order: { createdAt: 'DESC', historial: { fecha: 'ASC' } },
    });
  });

  it('returns a scholarship by id and rejects unknown ids', async () => {
    const beca = { id: 'beca-1' } as Beca;
    repository.findOne.mockResolvedValue(beca);
    await expect(service.findOne('beca-1')).resolves.toEqual(beca);

    repository.findOne.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rejects updating a scholarship that does not exist', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(
      service.update('missing', { montoMensual: 400000 }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('updates supplied fields while preserving unspecified fields', async () => {
    const beca = { id: 'beca-1', ...dto } as Beca;
    const update: UpdateBecaDto = { montoMensual: 400000 };
    repository.findOne.mockResolvedValue(beca);
    repository.save.mockResolvedValue({ ...beca, ...update });

    await expect(service.update('beca-1', update)).resolves.toEqual({
      ...beca,
      montoMensual: 400000,
    });
    expect(repository.save).toHaveBeenCalledWith({
      ...beca,
      montoMensual: 400000,
    });
  });
});
