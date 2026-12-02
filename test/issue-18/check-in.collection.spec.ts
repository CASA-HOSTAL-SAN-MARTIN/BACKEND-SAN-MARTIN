import { CheckIn } from '../../src/inventario/entities/check-in.entity';
import { CheckInService } from '../../src/inventario/check-in.service';
import { CheckInController } from '../../src/inventario/check-in.controller';
import { EvidenciaCheckIn } from '../../src/inventario/entities/evidencia-check-in.entity';
import { EvidenciaStorageService } from '../../src/inventario/evidencia-storage.service';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateCheckInDto } from '../../src/inventario/dto/create-check-in.dto';

describe('Check-in collection endpoint', () => {
  it('returns check-ins with their inventory and evidence relations', async () => {
    const checkIn = {
      id: 'check-in-1',
      habitacionId: '101',
      observaciones: 'Listo',
      createdAt: new Date('2026-01-01T00:00:00Z'),
      elementos: [{ id: 'item-1', ambiente: 'Habitación', nombre: 'Cama', estado: 'bueno' }],
      evidencias: [{ id: 'evidence-1' }],
    } as unknown as CheckIn;
    const repository = { find: jest.fn().mockResolvedValue([checkIn]) };
    const service = new CheckInService(
      repository as never,
      {} as unknown as import('typeorm').Repository<EvidenciaCheckIn>,
      {} as EvidenciaStorageService,
    );
    const result = await service.findAll();
    expect(repository.find).toHaveBeenCalledWith(expect.objectContaining({
      relations: { elementos: true, evidencias: true },
    }));
    expect(result[0]).toMatchObject({
      habitacion: '101',
      items: [{ id: 'item-1', ambiente: 'Habitación', elemento: 'Cama', estado: 'bueno' }],
      evidencias: [{ id: 'evidence-1' }],
    });

    const controller = new CheckInController(service);
    await expect(controller.findAll()).resolves.toEqual(result);
  });

  it('accepts and persists the CheckInPage fields without dropping the signature or item metadata', async () => {
    const request = {
      estudianteId: 'resident-1',
      habitacion: '101',
      camaId: 'bed-1',
      fechaIngreso: '2026-01-01',
      items: [{ ambiente: 'Habitación', elemento: 'Cama', estado: 'bueno', observacion: 'Sin daño' }],
      observacionesGenerales: 'Entrega completa',
      firma: 'data:image/png;base64,signature',
      creadoPor: 'ADMIN_SISTEMA',
    };
    const dto = plainToInstance(CreateCheckInDto, request);
    expect(validateSync(dto)).toEqual([]);

    const repository = {
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => ({ ...value, id: 'check-in-2', createdAt: new Date() })),
    };
    const service = new CheckInService(
      repository as never,
      {} as unknown as import('typeorm').Repository<EvidenciaCheckIn>,
      {} as EvidenciaStorageService,
    );
    const saved = await service.create(dto);
    expect(repository.save).toHaveBeenCalledWith(expect.objectContaining({
      habitacionId: '101',
      camaId: 'bed-1',
      firma: request.firma,
      creadoPor: 'ADMIN_SISTEMA',
      observaciones: 'Entrega completa',
      elementos: [{
        ambiente: 'Habitación',
        nombre: 'Cama',
        estado: 'bueno',
        cantidad: 1,
        observaciones: 'Sin daño',
      }],
    }));
    expect(saved).toMatchObject({ firma: request.firma, camaId: 'bed-1' });
  });
});
