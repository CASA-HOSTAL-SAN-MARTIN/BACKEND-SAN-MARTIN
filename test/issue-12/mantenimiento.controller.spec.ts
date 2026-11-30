import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { EstadoMantenimiento } from '../../src/mantenimiento/enums/estado-mantenimiento.enum';
import { MantenimientoController } from '../../src/mantenimiento/mantenimiento.controller';
import { MantenimientoService } from '../../src/mantenimiento/mantenimiento.service';

describe('MantenimientoController', () => {
  let controller: MantenimientoController;
  let service: jest.Mocked<Pick<MantenimientoService, 'findAll' | 'findOne' | 'updateEstado'>>;

  beforeEach(() => {
    service = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      updateEstado: jest.fn(),
    };
    controller = new MantenimientoController(service as unknown as MantenimientoService);
  });

  it('GET /api/mantenimiento consulta reportes', async () => {
    service.findAll.mockResolvedValue([{ id: '1' }] as any);
    await expect(controller.findAll()).resolves.toEqual([{ id: '1' }]);
    expect(service.findAll).toHaveBeenCalled();
  });

  it('GET /api/mantenimiento/:id consulta por identificador', async () => {
    service.findOne.mockResolvedValue({ id: '1' } as any);
    await expect(controller.findOne('1')).resolves.toEqual({ id: '1' });
    expect(service.findOne).toHaveBeenCalledWith('1');
  });

  it('PATCH /api/mantenimiento/:id/estado actualiza estado', async () => {
    service.updateEstado.mockResolvedValue({ id: '1', estado: EstadoMantenimiento.SOLUCIONADO } as any);
    const dto = { estado: EstadoMantenimiento.SOLUCIONADO };
    await expect(controller.updateEstado('1', dto as any)).resolves.toEqual({
      id: '1',
      estado: EstadoMantenimiento.SOLUCIONADO,
    });
    expect(service.updateEstado).toHaveBeenCalledWith('1', dto);
  });

  it('rechaza estados no permitidos mediante ValidationPipe', async () => {
    const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
    await expect(
      pipe.transform({ estado: 'invalido' }, { type: 'body', metatype: (await import('../../src/mantenimiento/dto/update-estado-mantenimiento.dto')).UpdateEstadoMantenimientoDto }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
