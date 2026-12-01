import { ROLES_KEY } from '../../src/auth/roles.decorator';
import { Role } from '../../src/common/enums/roles.enum';
import {
  EstadoCuentaResidenteDto,
  EstadoPagosResidenteDto,
  SaldosResidenteDto,
} from '../../src/pagos/dto/estado-cuenta-response.dto';
import { EstadoCuentaController } from '../../src/pagos/estado-cuenta.controller';
import { EstadoCuentaService } from '../../src/pagos/estado-cuenta.service';

describe('EstadoCuentaController', () => {
  let controller: EstadoCuentaController;
  let service: jest.Mocked<
    Pick<EstadoCuentaService, 'getEstadoCuenta' | 'getSaldos' | 'getEstadoPagos'>
  >;

  beforeEach(() => {
    service = {
      getEstadoCuenta: jest.fn(),
      getSaldos: jest.fn(),
      getEstadoPagos: jest.fn(),
    };
    controller = new EstadoCuentaController(
      service as unknown as EstadoCuentaService,
    );
  });

  it('delegates getEstadoCuenta to the service', async () => {
    const expected = { residenteId: 'res-1' } as EstadoCuentaResidenteDto;
    const query = { fechaCorte: '2026-12-01' };
    service.getEstadoCuenta.mockResolvedValue(expected);

    const result = await controller.getEstadoCuenta('res-1', query);

    expect(service.getEstadoCuenta).toHaveBeenCalledWith('res-1', query);
    expect(result).toEqual(expected);
  });

  it('delegates getSaldos to the service', async () => {
    const expected = { residenteId: 'res-1', saldoPendiente: 100000 } as SaldosResidenteDto;
    const query = { fechaCorte: '2026-12-01', diaVencimiento: 5 };
    service.getSaldos.mockResolvedValue(expected);

    const result = await controller.getSaldos('res-1', query);

    expect(service.getSaldos).toHaveBeenCalledWith('res-1', query);
    expect(result).toEqual(expected);
  });

  it('delegates getEstadoPagos to the service', async () => {
    const expected = { residenteId: 'res-1', tieneMora: true } as EstadoPagosResidenteDto;
    const query = {};
    service.getEstadoPagos.mockResolvedValue(expected);

    const result = await controller.getEstadoPagos('res-1', query);

    expect(service.getEstadoPagos).toHaveBeenCalledWith('res-1', query);
    expect(result).toEqual(expected);
  });

  it('restricts access to administrative and accounting roles', () => {
    const roles = Reflect.getMetadata(ROLES_KEY, EstadoCuentaController) as Role[];
    expect(roles).toEqual(
      expect.arrayContaining([
        Role.ADMIN_SISTEMA,
        Role.ADMIN_FUNDACION,
        Role.CONTABILIDAD,
      ]),
    );
  });
});
