import { PATH_METADATA, METHOD_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { BecasController } from '../../src/becas/becas.controller';
import { IncidentesController, ResidentIncidentesController } from '../../src/incidentes/incidentes.controller';
import { InformesController } from '../../src/informes/informes.controller';
import { MantenimientoController } from '../../src/mantenimiento/mantenimiento.controller';
import { ReportesDanosController as TicketsReportesDanosController } from '../../src/mantenimiento/reportes-danos.controller';

function route(controller: object, method: string) {
  const handler = (controller as Record<string, unknown>)[method] as object;
  return {
    path: Reflect.getMetadata(PATH_METADATA, handler),
    method: Reflect.getMetadata(METHOD_METADATA, handler),
  };
}

describe('admin API route declarations', () => {
  it('exposes maintenance, scholarship, and incident routes', () => {
    expect(Reflect.getMetadata(PATH_METADATA, MantenimientoController)).toBe('api/mantenimiento');
    expect(route(MantenimientoController.prototype, 'findAll')).toEqual({
      path: '/',
      method: RequestMethod.GET,
    });
    expect(route(MantenimientoController.prototype, 'findTickets')).toEqual({
      path: 'tickets',
      method: RequestMethod.GET,
    });
    expect(route(MantenimientoController.prototype, 'updateStatus')).toEqual({
      path: 'tickets/:id',
      method: RequestMethod.PATCH,
    });

    expect(Reflect.getMetadata(PATH_METADATA, TicketsReportesDanosController)).toBe(
      'api/reportes-danos/tickets',
    );
    expect(route(TicketsReportesDanosController.prototype, 'findAll')).toEqual({
      path: '/',
      method: RequestMethod.GET,
    });

    expect(Reflect.getMetadata(PATH_METADATA, BecasController)).toBe('api/becas');
    expect(route(BecasController.prototype, 'findAll').method).toBe(RequestMethod.GET);
    expect(route(BecasController.prototype, 'findOne')).toEqual({
      path: ':id',
      method: RequestMethod.GET,
    });
    expect(route(BecasController.prototype, 'create').method).toBe(RequestMethod.POST);
    expect(route(BecasController.prototype, 'update')).toEqual({
      path: ':id',
      method: RequestMethod.PUT,
    });

    expect(Reflect.getMetadata(PATH_METADATA, IncidentesController)).toBe('api/incidentes');
    expect(route(IncidentesController.prototype, 'findAll').method).toBe(RequestMethod.GET);
    expect(route(IncidentesController.prototype, 'findOne')).toEqual({
      path: ':id',
      method: RequestMethod.GET,
    });
    expect(route(IncidentesController.prototype, 'create').method).toBe(RequestMethod.POST);
    expect(Reflect.getMetadata(PATH_METADATA, ResidentIncidentesController)).toBe('api/residentes');
    expect(route(ResidentIncidentesController.prototype, 'findByResident')).toEqual({
      path: ':residenteId/incidentes',
      method: RequestMethod.GET,
    });
  });

  it('exposes all read-only report routes', () => {
    expect(Reflect.getMetadata(PATH_METADATA, InformesController)).toBe('api/informes');
    for (const name of ['ocupacion', 'pagos', 'convivencia', 'mantenimiento']) {
      expect(route(InformesController.prototype, name)).toEqual({
        path: name,
        method: RequestMethod.GET,
      });
    }
  });
});
