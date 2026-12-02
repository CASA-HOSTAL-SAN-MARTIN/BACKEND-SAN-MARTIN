import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { CreateBecaDto } from '../../src/becas/dto/create-beca.dto';
import { UpdateBecaDto } from '../../src/becas/dto/update-beca.dto';
import { Beca } from '../../src/becas/entities/beca.entity';
import { MovimientoBeca } from '../../src/becas/entities/movimiento-beca.entity';
import { BecasService } from '../../src/becas/becas.service';

describe('BecasService', () => {
  let service: BecasService;
  let becas: { find: jest.Mock; findOne: jest.Mock; create: jest.Mock; save: jest.Mock };
  let movimientos: { create: jest.Mock };

  beforeEach(() => {
    becas = {
      find: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn((value) => value as Beca),
      save: jest.fn((value) => Promise.resolve(value as Beca)),
    };
    movimientos = { create: jest.fn((value) => value as MovimientoBeca) };
    service = new BecasService(
      becas as unknown as Repository<Beca>,
      movimientos as unknown as Repository<MovimientoBeca>,
    );
  });

  it('lists and filters records with action history', async () => {
    const rows = [{ id: 'beca-1' }] as Beca[];
    (becas.find as jest.Mock).mockResolvedValue(rows);
    await expect(service.findAll({ estado: 'pendiente', numeroDocumento: '123' })).resolves.toBe(rows);
    expect(becas.find).toHaveBeenCalledWith(expect.objectContaining({
      where: { estado: 'pendiente', numeroDocumento: '123' },
      relations: { historial: true },
    }));

    (becas.findOne as jest.Mock).mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('creates a pending grant and records giro and conciliacion actions', async () => {
    const payload = {
      estudianteNombre: 'Estudiante',
      numeroDocumento: '123',
      entidadOtorgante: 'Fundación',
      tipoBeca: 'alojamiento',
      montoMensual: 500000,
      fechaInicio: '2026-01-01',
    } as CreateBecaDto;
    const created = await service.create(payload);
    expect(created.estado).toBe('pendiente');
    expect(created.historial).toHaveLength(1);

    (becas.findOne as jest.Mock).mockImplementation(({ where }) =>
      Promise.resolve({ ...created, id: where.id, historial: [] }),
    );
    const giro = await service.update('beca-1', {
      estado: 'girada',
      fechaGiro: '2026-01-05',
      valorGirado: 500000,
      referenciaGiro: 'TRX-1',
    } as UpdateBecaDto);
    expect(giro.estado).toBe('girada');
    expect(giro.historial[0].tipo).toBe('giro');

    (becas.findOne as jest.Mock).mockResolvedValue(giro);
    const conciliada = await service.update('beca-1', {
      estado: 'conciliada',
      fechaConciliacion: '2026-01-06',
      referenciaExtracto: 'EXT-1',
      valorConciliado: 500000,
    } as UpdateBecaDto);
    expect(conciliada.estado).toBe('conciliada');
    expect(conciliada.historial).toHaveLength(2);
  });

  it('rejects invalid state transitions and incomplete actions', async () => {
    (becas.findOne as jest.Mock).mockResolvedValue({
      id: 'beca-1',
      estado: 'pendiente',
      historial: [],
    });
    await expect(service.update('beca-1', { estado: 'conciliada' } as UpdateBecaDto))
      .rejects.toBeInstanceOf(ConflictException);
    await expect(service.update('beca-1', { estado: 'girada' } as UpdateBecaDto))
      .rejects.toBeInstanceOf(ConflictException);
  });
});
