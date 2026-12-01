import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateReporteDanoDto } from '../../src/reportes-danos/dto/create-reporte-dano.dto';

describe('CreateReporteDanoDto', () => {
  const validDto = (
    overrides: Partial<CreateReporteDanoDto> = {},
  ): CreateReporteDanoDto =>
    plainToInstance(CreateReporteDanoDto, {
      habitacionId: 'habitacion-01',
      descripcion: 'Daño en la cerradura de la puerta',
      ...overrides,
    });

  it('accepts a room id and non-empty description', async () => {
    await expect(validate(validDto())).resolves.toHaveLength(0);
  });

  it('rejects an empty, whitespace-only, or missing description', async () => {
    const empty = validDto({ descripcion: '' });
    const whitespace = validDto({ descripcion: '   ' });
    const missing = plainToInstance(CreateReporteDanoDto, {
      habitacionId: 'habitacion-01',
    });

    for (const dto of [empty, whitespace, missing]) {
      await expect(validate(dto)).resolves.toEqual(
        expect.arrayContaining([
          expect.objectContaining({ property: 'descripcion' }),
        ]),
      );
    }
  });

  it('rejects descriptions longer than 255 characters', async () => {
    const dto = validDto({ descripcion: 'x'.repeat(256) });

    await expect(validate(dto)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'descripcion' }),
      ]),
    );
  });

  it('requires a non-empty room id with a maximum length of 36', async () => {
    const empty = validDto({ habitacionId: '' });
    const tooLong = validDto({ habitacionId: 'x'.repeat(37) });

    await expect(validate(empty)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'habitacionId' }),
      ]),
    );
    await expect(validate(tooLong)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'habitacionId' }),
      ]),
    );
  });
});
