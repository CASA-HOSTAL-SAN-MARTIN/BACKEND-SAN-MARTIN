import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateCheckInDto } from '../../src/inventario/dto/create-check-in.dto';
import { CreateEvidenciasDto } from '../../src/inventario/dto/create-evidencias.dto';

describe('CheckIn DTOs', () => {
  const validCheckIn = (overrides: Partial<CreateCheckInDto> = {}): CreateCheckInDto =>
    plainToInstance(CreateCheckInDto, {
      estudianteId: 'est-001',
      habitacionId: 'hab-101',
      fechaIngreso: '2026-11-29T10:00:00.000Z',
      observaciones: 'Ingreso sin novedades',
      elementos: [
        { nombre: 'Cama sencilla', estado: 'bueno', cantidad: 1 },
        { nombre: 'Escritorio', estado: 'regular', observaciones: 'Leve rayón en esquina' },
      ],
      ...overrides,
    });

  describe('CreateCheckInDto', () => {
    it('accepts a valid check-in payload with initial inventory items', async () => {
      await expect(validate(validCheckIn())).resolves.toHaveLength(0);
    });

    it('trims surrounding whitespace from text fields', async () => {
      const dto = validCheckIn({
        estudianteId: '  est-001  ',
        habitacionId: '  hab-101  ',
        observaciones: '  Entrega inicial  ',
        elementos: [
          {
            nombre: '  Closet  ',
            estado: '  bueno  ',
            observaciones: '  Puertas alineadas  ',
          },
        ],
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
      expect(dto.estudianteId).toBe('est-001');
      expect(dto.habitacionId).toBe('hab-101');
      expect(dto.observaciones).toBe('Entrega inicial');
      expect(dto.elementos[0].nombre).toBe('Closet');
      expect(dto.elementos[0].estado).toBe('bueno');
      expect(dto.elementos[0].observaciones).toBe('Puertas alineadas');
    });

    it('rejects whitespace-only estudianteId, habitacionId, and element fields', async () => {
      const dto = validCheckIn({
        estudianteId: '   ',
        habitacionId: '\t',
        elementos: [{ nombre: '  ', estado: '   ' }],
      });

      const errors = await validate(dto);
      expect(errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ property: 'estudianteId' }),
          expect.objectContaining({ property: 'habitacionId' }),
          expect.objectContaining({ property: 'elementos' }),
        ]),
      );
    });

    it('rejects empty elementos array and invalid fechaIngreso', async () => {
      const dto = validCheckIn({
        fechaIngreso: 'fecha-invalida',
        elementos: [],
      });

      const errors = await validate(dto);
      expect(errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ property: 'fechaIngreso' }),
          expect.objectContaining({ property: 'elementos' }),
        ]),
      );
    });

    it('rejects non-positive cantidad in an inventory element', async () => {
      const dto = validCheckIn({
        elementos: [{ nombre: 'Silla', estado: 'bueno', cantidad: 0 }],
      });

      const errors = await validate(dto);
      expect(errors).toEqual(
        expect.arrayContaining([expect.objectContaining({ property: 'elementos' })]),
      );
    });
  });

  describe('CreateEvidenciasDto', () => {
    it('accepts an empty DTO for pure multipart file uploads', async () => {
      const dto = plainToInstance(CreateEvidenciasDto, {});
      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it('converts empty optional multipart strings to undefined', async () => {
      const dto = plainToInstance(CreateEvidenciasDto, {
        url: '   ',
        descripcion: '',
        elementoId: ' ',
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
      expect(dto.url).toBeUndefined();
      expect(dto.descripcion).toBeUndefined();
      expect(dto.elementoId).toBeUndefined();
    });

    it('rejects invalid URLs and invalid UUIDs', async () => {
      const dto = plainToInstance(CreateEvidenciasDto, {
        url: 'not-a-url',
        elementoId: 'invalid-uuid',
      });

      const errors = await validate(dto);
      expect(errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ property: 'url' }),
          expect.objectContaining({ property: 'elementoId' }),
        ]),
      );
    });

    it('accepts nested evidencias array with valid URLs', async () => {
      const dto = plainToInstance(CreateEvidenciasDto, {
        evidencias: [
          {
            url: 'https://cdn.example.com/evidencias/foto-1.jpg',
            descripcion: 'Pared norte',
          },
        ],
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });
  });
});
