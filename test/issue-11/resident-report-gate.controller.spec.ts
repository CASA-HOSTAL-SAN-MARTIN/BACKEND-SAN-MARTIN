import { ForbiddenException } from '@nestjs/common';
import { ApplicantOnboardingService } from '../../src/aspirantes/applicant-onboarding.service';
import { Role } from '../../src/common/enums/roles.enum';
import { CreateReporteDanoDto } from '../../src/mantenimiento/dto/create-reporte-dano.dto';
import { ReportesDanosController } from '../../src/mantenimiento/reportes-danos.controller';
import { MantenimientoService } from '../../src/mantenimiento/mantenimiento.service';

describe('Resident damage report gate', () => {
  const request = {
    user: { id: 'user-1', roles: [Role.ASPIRANTE_RESIDENTE] },
  };
  const dto: CreateReporteDanoDto = {
    habitacion: 'Habitación inventada',
    descripcion: 'La ventana tiene una fisura visible.',
    prioridad: 'media',
    motivoSinEvidencia: 'No tengo cámara disponible.',
  };

  it('restricts an applicant report to their assigned room', async () => {
    const maintenance = {
      createReport: jest.fn().mockResolvedValue({ id: 'ticket-1' }),
      findReports: jest.fn().mockResolvedValue([]),
    } as unknown as MantenimientoService;
    const onboarding = {
      requireAssignedRoom: jest.fn().mockResolvedValue(4),
    } as unknown as ApplicantOnboardingService;
    const controller = new ReportesDanosController(maintenance, onboarding);

    await controller.create(request as never, dto);

    expect(dto.habitacion).toBe('Habitación 4');
    expect(onboarding.requireAssignedRoom).toHaveBeenCalledWith('user-1');
    expect(maintenance.createReport).toHaveBeenCalledWith(dto, 'user-1', undefined);
  });

  it('blocks reports when the applicant has no room assignment', async () => {
    const maintenance = {
      createReport: jest.fn(),
      findReports: jest.fn(),
    } as unknown as MantenimientoService;
    const onboarding = {
      requireAssignedRoom: jest.fn().mockRejectedValue(new ForbiddenException()),
    } as unknown as ApplicantOnboardingService;
    const controller = new ReportesDanosController(maintenance, onboarding);

    await expect(controller.findAll(request as never)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(maintenance.findReports).not.toHaveBeenCalled();
  });
});
