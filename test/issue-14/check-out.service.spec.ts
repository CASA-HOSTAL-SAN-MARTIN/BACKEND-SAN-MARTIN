import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { CheckInService } from '../../src/inventario/check-in.service';
import { CheckOutService } from '../../src/inventario/check-out.service';
import { CheckOut } from '../../src/inventario/entities/check-out.entity';
import { EvidenciaCheckOut } from '../../src/inventario/entities/evidencia-check-out.entity';
import { EvidenciaStorageService } from '../../src/inventario/evidencia-storage.service';

describe('CheckOutService', () => {
  let service: CheckOutService;
  let checkOutRepository: jest.Mocked<Pick<Repository<CheckOut>, 'create' | 'save' | 'findOne'>>;
  let evidenciaRepository: jest.Mocked<Pick<Repository<EvidenciaCheckOut>, 'create' | 'save'>>;
  let checkInService: jest.Mocked<Pick<CheckInService, 'findOne'>>;
  let storageService: jest.Mocked<Pick<EvidenciaStorageService, 'storeFile'>>;

  const checkInId = '9e2d8a4b-6f4a-4e2c-9a1e-1d2b3c4d5e6f';
  const checkOutId = '8b1c2d3e-4f5a-6789-0abc-def123456789';

  beforeEach(() => {
    checkOutRepository = { create: jest.fn(), save: jest.fn(), findOne: jest.fn() };
    evidenciaRepository = { create: jest.fn(), save: jest.fn() };
    checkInService = { findOne: jest.fn() };
    storageService = { storeFile: jest.fn() };

    service = new CheckOutService(
      checkOutRepository as unknown as Repository<CheckOut>,
      evidenciaRepository as unknown as Repository<EvidenciaCheckOut>,
      checkInService as unknown as CheckInService,
      storageService as unknown as EvidenciaStorageService,
    );
  });

  it('registra inventario de salida vinculado al check-in', async () => {
    checkInService.findOne.mockResolvedValue({ id: checkInId, elementos: [] } as any);
    const saved = { id: checkOutId, checkInId, elementos: [], evidencias: [] } as any;
    checkOutRepository.create.mockReturnValue(saved);
    checkOutRepository.save.mockResolvedValue(saved);
    checkOutRepository.findOne.mockResolvedValue(saved);

    const result = await service.create({
      checkInId,
      fechaSalida: '2026-12-01T15:00:00.000Z',
      observaciones: 'Salida',
      firmaSalida: 'Ana',
      elementos: [{ nombre: 'Cama', estado: 'bueno', cantidad: 1 }],
    } as any);

    expect(checkInService.findOne).toHaveBeenCalledWith(checkInId);
    expect(checkOutRepository.save).toHaveBeenCalled();
    expect(result.id).toBe(checkOutId);
  });

  it('compara inventario inicial y de salida e identifica diferencias', async () => {
    checkOutRepository.findOne.mockResolvedValue({
      id: checkOutId,
      checkInId,
      elementos: [
        { nombre: 'Cama', estado: 'bueno', cantidad: 1, observaciones: null },
        { nombre: 'Escritorio', estado: 'dañado', cantidad: 1, observaciones: 'Rayón' },
      ],
      evidencias: [],
    } as any);
    checkInService.findOne.mockResolvedValue({
      id: checkInId,
      elementos: [
        { nombre: 'Cama', estado: 'bueno', cantidad: 1, observaciones: null },
        { nombre: 'Escritorio', estado: 'bueno', cantidad: 1, observaciones: null },
      ],
    } as any);

    const result = await service.getComparacion(checkOutId);

    expect(result.checkInId).toBe(checkInId);
    expect(result.elementos).toHaveLength(2);
    const escritorio = result.elementos.find((e: any) => e.nombre === 'Escritorio');
    expect(escritorio).toBeDefined();
    expect(escritorio?.tieneDiferencia).toBe(true);
    expect(result.diferencias.length).toBeGreaterThan(0);
  });

  it('asocia evidencias fotográficas al check-out', async () => {
    checkOutRepository.findOne.mockResolvedValue({ id: checkOutId, elementos: [], evidencias: [] } as any);
    storageService.storeFile.mockResolvedValue({
      url: '/uploads/check-out/1/foto.jpg',
      nombreArchivo: 'foto.jpg',
      mimeType: 'image/jpeg',
      tamanoBytes: 100,
    } as any);
    evidenciaRepository.create.mockImplementation((x) => x as any);
    evidenciaRepository.save.mockImplementation(async (x) => x as any);

    const result = await service.addEvidencias(checkOutId, [{ originalname: 'foto.jpg' } as any]);

    expect(storageService.storeFile).toHaveBeenCalled();
    expect(result[0]).toEqual(expect.objectContaining({ checkOutId, url: '/uploads/check-out/1/foto.jpg' }));
  });

  it('lanza NotFoundException si el check-out no existe', async () => {
    checkOutRepository.findOne.mockResolvedValue(null);
    await expect(service.findOne(checkOutId)).rejects.toThrow(NotFoundException);
  });
});
