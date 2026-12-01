import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ConsultaEstadoPagosDto } from '../../src/pagos/dto/consulta-estado-pagos.dto';

describe('ConsultaEstadoPagosDto', () => {
  it('accepts an empty query object', async () => {
    const dto = plainToInstance(ConsultaEstadoPagosDto, {});
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('accepts valid fechaCorte and transforms string diaVencimiento', async () => {
    const dto = plainToInstance(ConsultaEstadoPagosDto, {
      fechaCorte: '2026-12-01',
      diaVencimiento: '5',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.diaVencimiento).toBe(5);
  });

  it('rejects invalid fechaCorte and out-of-range diaVencimiento', async () => {
    const dto = plainToInstance(ConsultaEstadoPagosDto, {
      fechaCorte: 'no-es-fecha',
      diaVencimiento: '35',
    });

    const errors = await validate(dto);
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'fechaCorte' }),
        expect.objectContaining({ property: 'diaVencimiento' }),
      ]),
    );
  });
});
