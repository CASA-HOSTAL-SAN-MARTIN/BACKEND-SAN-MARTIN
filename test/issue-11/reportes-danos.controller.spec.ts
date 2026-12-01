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
import { ReportesDanosController } from '../../src/reportes-danos/reportes-danos.controller';
import { ReportesDanosService } from '../../src/reportes-danos/reportes-danos.service';

const createContext = (handler: object, roles: Role[]): ExecutionContext =>
  ({
    getHandler: () => handler,
    getClass: () => ReportesDanosController,
    switchToHttp: () => ({
      getRequest: () => ({ user: { roles } }),
    }),
  }) as unknown as ExecutionContext;

describe('ReportesDanosController', () => {
  it('delegates report operations to the service', async () => {
    const service = {
      create: jest.fn().mockResolvedValue({ id: 'report-1' }),
      findAll: jest.fn().mockResolvedValue([{ id: 'report-1' }]),
      findOne: jest.fn().mockResolvedValue({ id: 'report-1' }),
    } as unknown as ReportesDanosService;
    const controller = new ReportesDanosController(service);
    const dto = {
      habitacionId: 'habitacion-01',
      descripcion: 'Daño en la cerradura',
    };

    await expect(controller.create(dto)).resolves.toEqual({ id: 'report-1' });
    await expect(controller.findAll()).resolves.toEqual([{ id: 'report-1' }]);
    await expect(controller.findOne('report-1')).resolves.toEqual({
      id: 'report-1',
    });
    expect(service.create).toHaveBeenCalledWith(dto);
    expect(service.findAll).toHaveBeenCalled();
    expect(service.findOne).toHaveBeenCalledWith('report-1');
  });

  it('propagates a 404 for an unknown report id', async () => {
    const notFound = new NotFoundException();
    const service = {
      findOne: jest.fn().mockRejectedValue(notFound),
    } as unknown as ReportesDanosService;
    const controller = new ReportesDanosController(service);

    await expect(controller.findOne('missing')).rejects.toBe(notFound);
    expect(notFound.getStatus()).toBe(404);
  });

  it('applies JWT and the specified role rules for write and read routes', () => {
    expect(
      Reflect.getMetadata(GUARDS_METADATA, ReportesDanosController),
    ).toEqual([JwtAuthGuard, RolesGuard]);

    const writeRoles = [
      Role.ADMIN_SISTEMA,
      Role.MONITORA,
      Role.ASPIRANTE_RESIDENTE,
    ];
    const readRoles = [
      ...writeRoles,
      Role.TECNICO_MANTENIMIENTO,
      Role.ADMIN_FUNDACION,
      Role.COORDINACION_BIENESTAR,
    ];
    const createHandler = ReportesDanosController.prototype.create;
    const findAllHandler = ReportesDanosController.prototype.findAll;
    expect(Reflect.getMetadata(ROLES_KEY, createHandler)).toEqual(writeRoles);
    expect(Reflect.getMetadata(ROLES_KEY, findAllHandler)).toEqual(readRoles);

    const guard = new RolesGuard(new Reflector());
    expect(
      guard.canActivate(createContext(createHandler, [Role.MONITORA])),
    ).toBe(true);
    expect(() =>
      guard.canActivate(
        createContext(createHandler, [Role.TECNICO_MANTENIMIENTO]),
      ),
    ).toThrow(ForbiddenException);
    expect(
      guard.canActivate(
        createContext(findAllHandler, [Role.TECNICO_MANTENIMIENTO]),
      ),
    ).toBe(true);
    expect(() =>
      guard.canActivate(createContext(findAllHandler, [Role.PORTERIA])),
    ).toThrow(ForbiddenException);
  });
});
