import { ROLES_KEY } from '../../src/auth/roles.decorator';
import { Role } from '../../src/common/enums/roles.enum';
import { CheckInController } from '../../src/inventario/check-in.controller';
import { CheckInService } from '../../src/inventario/check-in.service';
import { CreateCheckInDto } from '../../src/inventario/dto/create-check-in.dto';
import { CreateEvidenciasDto } from '../../src/inventario/dto/create-evidencias.dto';
import { CheckIn } from '../../src/inventario/entities/check-in.entity';
import { EvidenciaCheckIn } from '../../src/inventario/entities/evidencia-check-in.entity';
import { UploadedEvidenceFile } from '../../src/inventario/interfaces/uploaded-evidence-file.interface';

describe('CheckInController', () => {
  let controller: CheckInController;
  let service: jest.Mocked<Pick<CheckInService, 'create' | 'findOne' | 'addEvidencias'>>;

  beforeEach(() => {
    service = {
      create: jest.fn(),
      findOne: jest.fn(),
      addEvidencias: jest.fn(),
    };
    controller = new CheckInController(service as unknown as CheckInService);
  });

  it('delegates check-in creation to the service', async () => {
    const dto: CreateCheckInDto = {
      estudianteId: 'est-1',
      habitacionId: 'hab-101',
      fechaIngreso: '2026-11-29',
      elementos: [{ nombre: 'Cama', estado: 'bueno' }],
    };
    const expected = { id: 'check-in-1' } as CheckIn;
    service.create.mockResolvedValue(expected);

    const result = await controller.create(dto);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(expected);
  });

  it('delegates findOne to the service', async () => {
    const expected = { id: 'check-in-1' } as CheckIn;
    service.findOne.mockResolvedValue(expected);

    const result = await controller.findOne('check-in-1');

    expect(service.findOne).toHaveBeenCalledWith('check-in-1');
    expect(result).toEqual(expected);
  });

  it('delegates addEvidencias to the service', async () => {
    const dto: CreateEvidenciasDto = { descripcion: 'Foto general' };
    const files: UploadedEvidenceFile[] = [
      {
        originalname: 'foto.jpg',
        mimetype: 'image/jpeg',
        size: 100,
        buffer: Buffer.from('img'),
      },
    ];
    const expected = [{ id: 'ev-1' } as EvidenciaCheckIn];
    service.addEvidencias.mockResolvedValue(expected);

    const result = await controller.addEvidencias('check-in-1', dto, files);

    expect(service.addEvidencias).toHaveBeenCalledWith('check-in-1', dto, files);
    expect(result).toEqual(expected);
  });

  it('requires authorized staff roles on the controller', () => {
    const roles = Reflect.getMetadata(ROLES_KEY, CheckInController) as Role[];
    expect(roles).toEqual(
      expect.arrayContaining([
        Role.ADMIN_SISTEMA,
        Role.COORDINACION_BIENESTAR,
        Role.ADMIN_FUNDACION,
        Role.MONITORA,
      ]),
    );
  });
});
