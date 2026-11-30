import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { CheckInService } from '../../src/inventario/check-in.service';
import { CreateCheckInDto } from '../../src/inventario/dto/create-check-in.dto';
import { CheckIn } from '../../src/inventario/entities/check-in.entity';
import { ElementoInventario } from '../../src/inventario/entities/elemento-inventario.entity';
import { EvidenciaCheckIn } from '../../src/inventario/entities/evidencia-check-in.entity';
import { EvidenciaStorageService } from '../../src/inventario/evidencia-storage.service';
import { UploadedEvidenceFile } from '../../src/inventario/interfaces/uploaded-evidence-file.interface';

describe('CheckInService', () => {
  let service: CheckInService;
  let checkInRepository: jest.Mocked<Pick<Repository<CheckIn>, 'create' | 'save' | 'findOne'>>;
  let evidenciaRepository: jest.Mocked<Pick<Repository<EvidenciaCheckIn>, 'create' | 'save'>>;
  let storageService: jest.Mocked<Pick<EvidenciaStorageService, 'storeFile'>>;

  const checkInId = '9e2d8a4b-6f4a-4e2c-9a1e-1d2b3c4d5e6f';
  const elementoId = 'c4a1d2e3-4b5c-6d7e-8f9a-0b1c2d3e4f5a';

  beforeEach(() => {
    checkInRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
    };
    evidenciaRepository = {
      create: jest.fn(),
      save: jest.fn(),
    };
    storageService = {
      storeFile: jest.fn(),
    };

    service = new CheckInService(
      checkInRepository as unknown as Repository<CheckIn>,
      evidenciaRepository as unknown as Repository<EvidenciaCheckIn>,
      storageService as unknown as EvidenciaStorageService,
    );
  });

  describe('create', () => {
    it('creates and saves a check-in with student, room, entry date, and room items', async () => {
      const dto: CreateCheckInDto = {
        estudianteId: 'est-123',
        habitacionId: 'hab-101',
        fechaIngreso: '2026-11-29T10:00:00.000Z',
        observaciones: 'Entrega inicial sin novedades',
        elementos: [
          { nombre: 'Cama', estado: 'bueno', cantidad: 1 },
          { nombre: 'Escritorio', estado: 'regular', observaciones: 'Rayón superficial' },
        ],
      };

      const expected = {
        id: checkInId,
        estudianteId: dto.estudianteId,
        habitacionId: dto.habitacionId,
        fechaIngreso: new Date(dto.fechaIngreso),
        observaciones: dto.observaciones ?? null,
        elementos: dto.elementos as unknown as ElementoInventario[],
        evidencias: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      } as CheckIn;

      checkInRepository.create.mockReturnValue(expected);
      checkInRepository.save.mockResolvedValue(expected);

      const result = await service.create(dto);

      expect(checkInRepository.create).toHaveBeenCalledWith({
        estudianteId: 'est-123',
        habitacionId: 'hab-101',
        fechaIngreso: new Date('2026-11-29T10:00:00.000Z'),
        observaciones: 'Entrega inicial sin novedades',
        elementos: [
          { nombre: 'Cama', estado: 'bueno', cantidad: 1, observaciones: null },
          {
            nombre: 'Escritorio',
            estado: 'regular',
            cantidad: 1,
            observaciones: 'Rayón superficial',
          },
        ],
        evidencias: [],
      });
      expect(checkInRepository.save).toHaveBeenCalledWith(expected);
      expect(result).toEqual(expected);
    });
  });

  describe('findOne', () => {
    it('returns the check-in with its inventory items and evidences', async () => {
      const checkIn = {
        id: checkInId,
        elementos: [{ id: elementoId, nombre: 'Cama', estado: 'bueno' }],
        evidencias: [],
      } as unknown as CheckIn;

      checkInRepository.findOne.mockResolvedValue(checkIn);

      const result = await service.findOne(checkInId);

      expect(checkInRepository.findOne).toHaveBeenCalledWith({
        where: { id: checkInId },
        relations: { elementos: true, evidencias: true },
        order: { elementos: { createdAt: 'ASC' }, evidencias: { createdAt: 'ASC' } },
      });
      expect(result).toEqual(checkIn);
    });

    it('throws NotFoundException when check-in does not exist', async () => {
      checkInRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(checkInId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('addEvidencias', () => {
    const existingCheckIn = {
      id: checkInId,
      elementos: [{ id: elementoId, nombre: 'Cama', estado: 'bueno' }],
      evidencias: [],
    } as unknown as CheckIn;

    it('attaches uploaded image files to the check-in', async () => {
      checkInRepository.findOne.mockResolvedValue(existingCheckIn);
      const file: UploadedEvidenceFile = {
        originalname: 'cama.jpg',
        mimetype: 'image/jpeg',
        size: 1200,
        buffer: Buffer.from('img'),
      };
      storageService.storeFile.mockResolvedValue({
        url: '/uploads/check-in/1/cama.jpg',
        nombreArchivo: 'cama.jpg',
        mimeType: 'image/jpeg',
        tamanoBytes: 1200,
      });

      const createdEntity = {
        checkInId,
        elementoId,
        url: '/uploads/check-in/1/cama.jpg',
        nombreArchivo: 'cama.jpg',
        mimeType: 'image/jpeg',
        tamanoBytes: 1200,
        descripcion: 'Foto de la cama',
      } as EvidenciaCheckIn;

      evidenciaRepository.create.mockReturnValue(createdEntity);
      (
        evidenciaRepository.save as unknown as jest.Mock<
          Promise<EvidenciaCheckIn[]>,
          [EvidenciaCheckIn[]]
        >
      ).mockImplementation(async (items) => items);

      const result = await service.addEvidencias(
        checkInId,
        { descripcion: 'Foto de la cama', elementoId },
        [file],
      );

      expect(storageService.storeFile).toHaveBeenCalledWith(checkInId, file);
      expect(evidenciaRepository.create).toHaveBeenCalledWith({
        checkInId,
        elementoId,
        url: '/uploads/check-in/1/cama.jpg',
        nombreArchivo: 'cama.jpg',
        mimeType: 'image/jpeg',
        tamanoBytes: 1200,
        descripcion: 'Foto de la cama',
      });
      expect(result).toEqual([createdEntity]);
    });

    it('attaches external photo URLs provided via JSON', async () => {
      checkInRepository.findOne.mockResolvedValue(existingCheckIn);
      evidenciaRepository.create.mockImplementation((input) => input as EvidenciaCheckIn);
      (
        evidenciaRepository.save as unknown as jest.Mock<
          Promise<EvidenciaCheckIn[]>,
          [EvidenciaCheckIn[]]
        >
      ).mockImplementation(async (items) => items);

      const result = await service.addEvidencias(checkInId, {
        evidencias: [
          {
            url: 'https://cdn.example.com/fotos/escritorio.png',
            descripcion: 'Estado del escritorio',
          },
        ],
      });

      expect(result).toEqual([
        expect.objectContaining({
          checkInId,
          url: 'https://cdn.example.com/fotos/escritorio.png',
          nombreArchivo: 'escritorio.png',
          descripcion: 'Estado del escritorio',
        }),
      ]);
    });

    it('throws BadRequestException when neither files nor URLs are provided', async () => {
      checkInRepository.findOne.mockResolvedValue(existingCheckIn);

      await expect(service.addEvidencias(checkInId, {}, [])).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when elementoId does not belong to the check-in', async () => {
      checkInRepository.findOne.mockResolvedValue(existingCheckIn);

      await expect(
        service.addEvidencias(checkInId, {
          url: 'https://cdn.example.com/fotos/cama.jpg',
          elementoId: '00000000-0000-0000-0000-000000000000',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when check-in does not exist', async () => {
      checkInRepository.findOne.mockResolvedValue(null);

      await expect(
        service.addEvidencias(checkInId, { url: 'https://cdn.example.com/fotos/cama.jpg' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
