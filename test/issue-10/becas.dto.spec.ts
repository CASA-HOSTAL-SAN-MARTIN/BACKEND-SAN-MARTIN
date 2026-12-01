import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateBecaDto } from '../../src/becas/dto/create-beca.dto';
import { UpdateBecaDto } from '../../src/becas/dto/update-beca.dto';

describe('Beca DTOs', () => {
  const validBeca = (overrides: Partial<CreateBecaDto> = {}): CreateBecaDto =>
    plainToInstance(CreateBecaDto, {
      residenteId: 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb',
      tipoBeca: 'Beca de alojamiento',
      montoMensual: 350000.5,
      entidadFinanciadora: 'Universidad del Otún',
      ...overrides,
    });

  it('accepts valid scholarship data', async () => {
    await expect(validate(validBeca())).resolves.toHaveLength(0);
  });

  it('rejects missing required text fields', async () => {
    const dto = validBeca({
      residenteId: '',
      tipoBeca: '',
      entidadFinanciadora: '',
    });

    await expect(validate(dto)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'residenteId' }),
        expect.objectContaining({ property: 'tipoBeca' }),
        expect.objectContaining({ property: 'entidadFinanciadora' }),
      ]),
    );
  });

  it('rejects amounts with more than two decimal places or outside the column range', async () => {
    const excessiveDecimals = validBeca({ montoMensual: 350000.555 });
    const excessiveAmount = validBeca({ montoMensual: 10000000000 });
    const negativeAmount = validBeca({ montoMensual: -1 });
    const stringAmount = Object.assign(validBeca(), {
      montoMensual: '350000.50',
    });

    await expect(validate(excessiveDecimals)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'montoMensual' }),
      ]),
    );
    await expect(validate(excessiveAmount)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'montoMensual' }),
      ]),
    );
    await expect(validate(negativeAmount)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'montoMensual' }),
      ]),
    );
    await expect(validate(stringAmount)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'montoMensual' }),
      ]),
    );
  });

  it('allows omitted update fields but rejects null for non-nullable columns', async () => {
    const emptyUpdate = plainToInstance(UpdateBecaDto, {});
    const nullAmount = plainToInstance(UpdateBecaDto, { montoMensual: null });

    await expect(validate(emptyUpdate)).resolves.toHaveLength(0);
    await expect(validate(nullAmount)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'montoMensual' }),
      ]),
    );
  });
});
