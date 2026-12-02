import { Repository, SelectQueryBuilder } from 'typeorm';
import { CreateIncidenteDto } from '../../src/incidentes/dto/create-incidente.dto';
import { Incidente } from '../../src/incidentes/entities/incidente.entity';
import { ImplicadoIncidente } from '../../src/incidentes/entities/implicado-incidente.entity';
import { MovimientoIncidente } from '../../src/incidentes/entities/movimiento-incidente.entity';
import { IncidenteEvidenceStorageService } from '../../src/incidentes/incidente-evidence-storage.service';
import { IncidentesService } from '../../src/incidentes/incidentes.service';

describe('IncidentesService', () => {
  let service: IncidentesService;
  let incidentes: {
    find: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    createQueryBuilder: jest.Mock;
  };
  let implicados: { create: jest.Mock };
  let movimientos: { create: jest.Mock };
  let queryBuilder: Partial<SelectQueryBuilder<Incidente>>;

  beforeEach(() => {
    queryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };
    incidentes = {
      find: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn((value) => value as Incidente),
      save: jest.fn((value) => Promise.resolve({ ...value, id: 'incidente-1' } as Incidente)),
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    };
    implicados = { create: jest.fn((value) => value as ImplicadoIncidente) };
    movimientos = { create: jest.fn((value) => value as MovimientoIncidente) };
    service = new IncidentesService(
      incidentes as unknown as Repository<Incidente>,
      implicados as unknown as Repository<ImplicadoIncidente>,
      movimientos as unknown as Repository<MovimientoIncidente>,
      { store: jest.fn() } as unknown as IncidenteEvidenceStorageService,
    );
  });

  it('lists and returns details with associated records', async () => {
    const rows = [{ id: 'incidente-1' }] as Incidente[];
    (incidentes.find as jest.Mock).mockResolvedValue(rows);
    await expect(service.findAll({ categoria: 'ruido' })).resolves.toBe(rows);
    expect(incidentes.find).toHaveBeenCalledWith(expect.objectContaining({
      where: { categoria: 'ruido' },
      relations: { implicados: true, historial: true },
    }));
    (incidentes.findOne as jest.Mock).mockResolvedValue({ id: 'incidente-1' });
    await expect(service.findOne('incidente-1')).resolves.toMatchObject({ id: 'incidente-1' });
  });

  it('persists implicated parties and registration history', async () => {
    const dto = {
      categoria: 'convivencia',
      gravedad: 'leve',
      fecha: '2026-01-01',
      lugar: 'Comedor',
      descripcion: 'Descripción',
      implicados: [{ nombre: 'Residente', numeroDocumento: '123', rol: 'residente' }],
    } as CreateIncidenteDto;
    (incidentes.findOne as jest.Mock).mockResolvedValue({ id: 'incidente-1', implicados: [], historial: [] });
    const record = await service.create(dto);
    expect(record.id).toBe('incidente-1');
    expect(incidentes.save).toHaveBeenCalledWith(expect.objectContaining({
      estado: 'registrado',
      implicados: [expect.objectContaining({ numeroDocumento: '123' })],
      historial: [expect.objectContaining({ estado: 'registrado' })],
    }));
  });

  it('queries resident history by document identifier', async () => {
    await service.findByResident('123');
    expect(queryBuilder.where).toHaveBeenCalledWith(
      'implicado.numeroDocumento = :residenteId',
      { residenteId: '123' },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'implicado.rol = :residentRole',
      { residentRole: 'residente' },
    );
    expect(queryBuilder.getMany).toHaveBeenCalled();
  });
});
