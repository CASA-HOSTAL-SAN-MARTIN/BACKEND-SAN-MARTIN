import { ROLES_KEY } from '../../src/auth/roles.decorator';
import { Role } from '../../src/common/enums/roles.enum';
import {
  InformeConvivenciaDto,
  InformeMantenimientoDto,
  InformeOcupacionDto,
  InformePagosDto,
} from '../../src/informes/dto/informes-response.dto';
import { InformesController } from '../../src/informes/informes.controller';
import { InformesService } from '../../src/informes/informes.service';

describe('InformesController', () => {
  let controller: InformesController;
  let service: jest.Mocked<
    Pick<
      InformesService,
      | 'getInformeOcupacion'
      | 'getInformePagos'
      | 'getInformeConvivencia'
      | 'getInformeMantenimiento'
    >
  >;

  beforeEach(() => {
    service = {
      getInformeOcupacion: jest.fn(),
      getInformePagos: jest.fn(),
      getInformeConvivencia: jest.fn(),
      getInformeMantenimiento: jest.fn(),
    };
    controller = new InformesController(service as unknown as InformesService);
  });

  it('delegates all four report endpoints to InformesService', async () => {
    const ocupacion = { resumen: { totalCamas: 10 } } as InformeOcupacionDto;
    const pagos = { resumen: { totalRecaudado: 500000 } } as InformePagosDto;
    const convivencia = { resumen: { totalReportesDanos: 2 } } as InformeConvivenciaDto;
    const mantenimiento = {
      resumen: { totalReportesMantenimiento: 3 },
    } as InformeMantenimientoDto;

    service.getInformeOcupacion.mockResolvedValue(ocupacion);
    service.getInformePagos.mockResolvedValue(pagos);
    service.getInformeConvivencia.mockResolvedValue(convivencia);
    service.getInformeMantenimiento.mockResolvedValue(mantenimiento);

    await expect(controller.getInformeOcupacion({ soloActivas: true })).resolves.toEqual(ocupacion);
    await expect(controller.getInformePagos({ residenteId: 'res-1' })).resolves.toEqual(pagos);
    await expect(controller.getInformeConvivencia({ habitacionId: 'hab-1' })).resolves.toEqual(
      convivencia,
    );
    await expect(controller.getInformeMantenimiento({ ubicacion: '204' })).resolves.toEqual(
      mantenimiento,
    );

    expect(service.getInformeOcupacion).toHaveBeenCalledWith({ soloActivas: true });
    expect(service.getInformePagos).toHaveBeenCalledWith({ residenteId: 'res-1' });
    expect(service.getInformeConvivencia).toHaveBeenCalledWith({ habitacionId: 'hab-1' });
    expect(service.getInformeMantenimiento).toHaveBeenCalledWith({ ubicacion: '204' });
  });

  it('defines role metadata per report endpoint', () => {
    expect(
      Reflect.getMetadata(ROLES_KEY, InformesController.prototype.getInformeOcupacion),
    ).toEqual(expect.arrayContaining([Role.ADMIN_SISTEMA, Role.COORDINACION_BIENESTAR, Role.MONITORA]));
    expect(
      Reflect.getMetadata(ROLES_KEY, InformesController.prototype.getInformePagos),
    ).toEqual(expect.arrayContaining([Role.ADMIN_SISTEMA, Role.CONTABILIDAD]));
    expect(
      Reflect.getMetadata(ROLES_KEY, InformesController.prototype.getInformeMantenimiento),
    ).toEqual(expect.arrayContaining([Role.ADMIN_SISTEMA, Role.TECNICO_MANTENIMIENTO]));
  });
});
