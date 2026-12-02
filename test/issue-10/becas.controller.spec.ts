import {
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from '../../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../src/auth/guards/roles.guard';
import { ROLES_KEY } from '../../src/auth/roles.decorator';
import { Role } from '../../src/common/enums/roles.enum';
import { BecasController } from '../../src/becas/becas.controller';
import { BecasService } from '../../src/becas/becas.service';

const createContext = (roles: Role[]): ExecutionContext =>
  ({
    getHandler: () => BecasController.prototype.findAll,
    getClass: () => BecasController,
    switchToHttp: () => ({
      getRequest: () => ({ user: { roles } }),
    }),
  }) as unknown as ExecutionContext;

const expectNotFound = async (operation: Promise<unknown>): Promise<void> => {
  let error: unknown;
  try {
    await operation;
  } catch (caught) {
    error = caught;
  }

  expect(error).toBeInstanceOf(NotFoundException);
  if (error instanceof NotFoundException) {
    expect(error.getStatus()).toBe(404);
  }
};

describe('BecasController', () => {
  it('delegates scholarship CRUD operations to the service', async () => {
    const service = {
      create: jest.fn().mockResolvedValue({ id: 'beca-1' }),
      findAll: jest.fn().mockResolvedValue([{ id: 'beca-1' }]),
      findOne: jest.fn().mockResolvedValue({ id: 'beca-1' }),
      update: jest.fn().mockResolvedValue({ id: 'beca-1' }),
    } as unknown as BecasService;
    const controller = new BecasController(service);
    const dto = {
      residenteId: 'resident-1',
      tipoBeca: 'Beca de alojamiento',
      montoMensual: 350000.5,
      entidadFinanciadora: 'Universidad del Otún',
    };
    const update = { montoMensual: 400000 };

    await expect(controller.create(dto)).resolves.toEqual({ id: 'beca-1' });
    await expect(controller.findAll()).resolves.toEqual([{ id: 'beca-1' }]);
    await expect(controller.findOne('beca-1')).resolves.toEqual({
      id: 'beca-1',
    });
    await expect(controller.update('beca-1', update)).resolves.toEqual({
      id: 'beca-1',
    });
    expect(service.create).toHaveBeenCalledWith(dto);
    expect(service.findAll).toHaveBeenCalledWith({
      estado: undefined,
      numeroDocumento: undefined,
    });
    expect(service.findOne).toHaveBeenCalledWith('beca-1');
    expect(service.update).toHaveBeenCalledWith('beca-1', update);
  });

  it('propagates not found errors from GET and PUT by id', async () => {
    const notFound = new NotFoundException();
    const service = {
      findOne: jest.fn().mockRejectedValue(notFound),
      update: jest.fn().mockRejectedValue(notFound),
    } as unknown as BecasService;
    const controller = new BecasController(service);

    await expectNotFound(controller.findOne('missing'));
    await expectNotFound(
      controller.update('missing', { montoMensual: 400000 }),
    );
  });

  it('protects endpoints with JWT and restricts access to the configured roles', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, BecasController)).toEqual([
      JwtAuthGuard,
      RolesGuard,
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, BecasController)).toEqual([
      Role.ADMIN_SISTEMA,
      Role.ADMIN_FUNDACION,
      Role.CONTABILIDAD,
      Role.COORDINACION_BIENESTAR,
    ]);

    const guard = new RolesGuard(new Reflector());
    expect(guard.canActivate(createContext([Role.ADMIN_SISTEMA]))).toBe(true);
    expect(guard.canActivate(createContext([Role.ADMIN_FUNDACION]))).toBe(true);
    expect(() => guard.canActivate(createContext([Role.PORTERIA]))).toThrow(
      ForbiddenException,
    );
  });
});
