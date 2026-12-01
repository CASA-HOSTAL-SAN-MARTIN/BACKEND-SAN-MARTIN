import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EstadoCama } from '../../src/camas/enums/estado-cama.enum';
import {
  InformeConvivenciaQueryDto,
  InformeMantenimientoQueryDto,
  InformeOcupacionQueryDto,
  InformePagosQueryDto,
} from '../../src/informes/dto/informe-query.dto';
import { EstadoMantenimiento } from '../../src/mantenimiento/enums/estado-mantenimiento.enum';
import { MetodoPago } from '../../src/pagos/enums/metodo-pago.enum';
import { TipoPago } from '../../src/pagos/enums/tipo-pago.enum';

describe('Informes Query DTOs', () => {
  it('validates and transforms InformeOcupacionQueryDto', async () => {
    const dto = plainToInstance(InformeOcupacionQueryDto, {
      habitacionId: '  habitacion-01  ',
      estadoCama: EstadoCama.OCUPADO,
      estudianteId: '  est-1  ',
      soloActivas: 'true',
      fechaInicio: '2026-11-01',
      fechaFin: '2026-12-01',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.habitacionId).toBe('habitacion-01');
    expect(dto.estudianteId).toBe('est-1');
    expect(dto.soloActivas).toBe(true);
  });

  it('validates InformePagosQueryDto and rejects invalid enums', async () => {
    const valid = plainToInstance(InformePagosQueryDto, {
      residenteId: 'res-1',
      tipo: TipoPago.MENSUALIDAD,
      metodoPago: MetodoPago.TRANSFERENCIA,
    });
    await expect(validate(valid)).resolves.toHaveLength(0);

    const invalid = plainToInstance(InformePagosQueryDto, {
      tipo: 'invalido',
      fechaInicio: 'no-fecha',
    });
    const errors = await validate(invalid);
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'tipo' }),
        expect.objectContaining({ property: 'fechaInicio' }),
      ]),
    );
  });

  it('validates InformeConvivenciaQueryDto and converts empty strings to undefined', async () => {
    const dto = plainToInstance(InformeConvivenciaQueryDto, {
      habitacionId: '   ',
      busqueda: '  cerradura  ',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.habitacionId).toBeUndefined();
    expect(dto.busqueda).toBe('cerradura');
  });

  it('validates InformeMantenimientoQueryDto', async () => {
    const dto = plainToInstance(InformeMantenimientoQueryDto, {
      estado: EstadoMantenimiento.EN_PROCESO,
      ubicacion: '  Habitación 204  ',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.ubicacion).toBe('Habitación 204');
  });
});
