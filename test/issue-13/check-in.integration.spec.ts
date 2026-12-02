import {
  ExecutionContext,
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { existsSync, mkdtempSync, rmSync } from 'fs';
import { AddressInfo } from 'net';
import * as os from 'os';
import * as path from 'path';
import { JwtAuthGuard } from '../../src/auth/guards/jwt-auth.guard';
import { Role } from '../../src/common/enums/roles.enum';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { CheckIn } from '../../src/inventario/entities/check-in.entity';
import { CheckOut } from '../../src/inventario/entities/check-out.entity';
import { ElementoCheckOut } from '../../src/inventario/entities/elemento-check-out.entity';
import { ElementoInventario } from '../../src/inventario/entities/elemento-inventario.entity';
import { EvidenciaCheckIn } from '../../src/inventario/entities/evidencia-check-in.entity';
import { EvidenciaCheckOut } from '../../src/inventario/entities/evidencia-check-out.entity';
import { InventarioModule } from '../../src/inventario/inventario.module';

class InMemoryCheckInStore {
  private readonly checkIns = new Map<string, CheckIn>();
  private readonly evidencias = new Map<string, EvidenciaCheckIn[]>();

  readonly checkInRepository = {
    create: (data: Partial<CheckIn>): CheckIn => ({
      ...(data as CheckIn),
      elementos: (data.elementos ?? []).map((el) => ({ ...el })),
      evidencias: [],
    }),
    save: async (entity: CheckIn): Promise<CheckIn> => {
      const now = new Date();
      const id = entity.id ?? randomUUID();
      const savedElementos: ElementoInventario[] = (entity.elementos ?? []).map((el) => ({
        id: el.id ?? randomUUID(),
        checkInId: id,
        nombre: el.nombre,
        estado: el.estado,
        cantidad: el.cantidad ?? 1,
        observaciones: el.observaciones ?? null,
        createdAt: el.createdAt ?? now,
      }));
      const saved: CheckIn = {
        id,
        estudianteId: entity.estudianteId,
        habitacionId: entity.habitacionId,
        fechaIngreso: entity.fechaIngreso,
        observaciones: entity.observaciones ?? null,
        elementos: savedElementos,
        evidencias: this.evidencias.get(id) ?? [],
        createdAt: entity.createdAt ?? now,
        updatedAt: now,
      };
      this.checkIns.set(id, saved);
      return { ...saved, elementos: [...saved.elementos], evidencias: [...saved.evidencias] };
    },
    findOne: async (options: { where: { id: string } }): Promise<CheckIn | null> => {
      const found = this.checkIns.get(options.where.id);
      if (!found) {
        return null;
      }
      return {
        ...found,
        elementos: [...found.elementos],
        evidencias: [...(this.evidencias.get(found.id) ?? [])],
      };
    },
  };

  readonly evidenciaRepository = {
    create: (data: Partial<EvidenciaCheckIn>): EvidenciaCheckIn => ({
      ...(data as EvidenciaCheckIn),
    }),
    save: async (items: EvidenciaCheckIn[]): Promise<EvidenciaCheckIn[]> => {
      const now = new Date();
      const savedItems = items.map((item) => {
        const saved: EvidenciaCheckIn = {
          id: item.id ?? randomUUID(),
          checkInId: item.checkInId,
          elementoId: item.elementoId ?? null,
          url: item.url,
          nombreArchivo: item.nombreArchivo ?? null,
          mimeType: item.mimeType ?? null,
          tamanoBytes: item.tamanoBytes ?? null,
          descripcion: item.descripcion ?? null,
          createdAt: item.createdAt ?? now,
        };
        const current = this.evidencias.get(saved.checkInId) ?? [];
        current.push(saved);
        this.evidencias.set(saved.checkInId, current);
        return saved;
      });
      return savedItems;
    },
  };
}

describe('Check-in e Inventario API (Integration)', () => {
  let app: INestApplication;
  let baseUrl: string;
  let tempUploadDir: string;
  let store: InMemoryCheckInStore;
  const originalUploadDir = process.env.UPLOAD_DIR;
  const originalStorageEndpoint = process.env.STORAGE_ENDPOINT;
  const originalStorageBucket = process.env.STORAGE_BUCKET;

  const authHeaders = (role: Role = Role.MONITORA): Record<string, string> => ({
    Authorization: `Bearer test-token-${role}`,
    'x-test-role': role,
  });

  beforeAll(async () => {
    tempUploadDir = mkdtempSync(path.join(os.tmpdir(), 'san-martin-checkin-int-'));
    process.env.UPLOAD_DIR = tempUploadDir;
    delete process.env.STORAGE_ENDPOINT;
    delete process.env.STORAGE_BUCKET;

    store = new InMemoryCheckInStore();

    const moduleRef = await Test.createTestingModule({
      imports: [InventarioModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext): boolean => {
          const req = context.switchToHttp().getRequest<{
            headers: Record<string, string | string[] | undefined>;
            user?: { id: string; roles: Role[] };
          }>();
          const auth = req.headers.authorization;
          if (!auth || typeof auth !== 'string' || !auth.startsWith('Bearer ')) {
            throw new UnauthorizedException('Token requerido');
          }
          const headerRole = req.headers['x-test-role'];
          const role =
            typeof headerRole === 'string' && Object.values(Role).includes(headerRole as Role)
              ? (headerRole as Role)
              : Role.MONITORA;
          req.user = { id: 'test-user-1', roles: [role] };
          return true;
        },
      })
      .overrideProvider(getRepositoryToken(CheckIn))
      .useValue(store.checkInRepository)
      .overrideProvider(getRepositoryToken(ElementoInventario))
      .useValue({})
      .overrideProvider(getRepositoryToken(EvidenciaCheckIn))
      .useValue(store.evidenciaRepository)
      .overrideProvider(getRepositoryToken(CheckOut))
      .useValue({})
      .overrideProvider(getRepositoryToken(ElementoCheckOut))
      .useValue({})
      .overrideProvider(getRepositoryToken(EvidenciaCheckOut))
      .useValue({})
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new HttpExceptionFilter());

    const swaggerConfig = new DocumentBuilder().setTitle('Test API').setVersion('1.0').build();
    SwaggerModule.createDocument(app, swaggerConfig);

    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    rmSync(tempUploadDir, { recursive: true, force: true });
    process.env.UPLOAD_DIR = originalUploadDir;
    process.env.STORAGE_ENDPOINT = originalStorageEndpoint;
    process.env.STORAGE_BUCKET = originalStorageBucket;
  });

  it('requires authentication and authorized staff roles', async () => {
    const unauthenticated = await fetch(`${baseUrl}/api/check-in/${randomUUID()}`);
    expect(unauthenticated.status).toBe(401);

    const forbidden = await fetch(`${baseUrl}/api/check-in/${randomUUID()}`, {
      headers: authHeaders(Role.ASPIRANTE_RESIDENTE),
    });
    expect(forbidden.status).toBe(403);
  });

  it('registers a check-in, retrieves it with initial inventory, and attaches photo evidences', async () => {
    const createResponse = await fetch(`${baseUrl}/api/check-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        estudianteId: '  est-2026-001  ',
        habitacionId: '  hab-101  ',
        fechaIngreso: '2026-11-29T14:30:00.000Z',
        observaciones: '  Habitación verificada al ingreso  ',
        elementos: [
          { nombre: 'Cama sencilla', estado: 'bueno', cantidad: 1 },
          {
            nombre: 'Escritorio',
            estado: 'regular',
            cantidad: 1,
            observaciones: 'Marca pequeña en el borde',
          },
        ],
      }),
    });

    expect(createResponse.status).toBe(201);
    const created = (await createResponse.json()) as CheckIn;
    expect(created.id).toBeDefined();
    expect(created.estudianteId).toBe('est-2026-001');
    expect(created.habitacionId).toBe('hab-101');
    expect(created.fechaIngreso).toBe('2026-11-29T14:30:00.000Z');
    expect(created.observaciones).toBe('Habitación verificada al ingreso');
    expect(created.elementos).toHaveLength(2);
    expect(created.elementos[0]).toMatchObject({ nombre: 'Cama sencilla', estado: 'bueno' });
    expect(created.elementos[1]).toMatchObject({ nombre: 'Escritorio', estado: 'regular' });

    const elementoId = created.elementos[0].id;

    // Upload real multipart photo evidence
    const formData = new FormData();
    formData.append(
      'evidencias',
      new Blob([Buffer.from('fake-jpeg-data')], { type: 'image/jpeg' }),
      'cama-inicial.jpg',
    );
    formData.append('descripcion', 'Foto inicial de la cama');
    formData.append('elementoId', elementoId);

    const multipartResponse = await fetch(`${baseUrl}/api/check-in/${created.id}/evidencias`, {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
    });

    expect(multipartResponse.status).toBe(201);
    const multipartEvidences = (await multipartResponse.json()) as EvidenciaCheckIn[];
    expect(multipartEvidences).toHaveLength(1);
    expect(multipartEvidences[0]).toMatchObject({
      checkInId: created.id,
      elementoId,
      nombreArchivo: 'cama-inicial.jpg',
      mimeType: 'image/jpeg',
      descripcion: 'Foto inicial de la cama',
    });

    const savedFilename = multipartEvidences[0].url.split('/').pop() as string;
    expect(existsSync(path.join(tempUploadDir, 'check-in', created.id, savedFilename))).toBe(true);

    // Attach external URL evidence via JSON
    const jsonEvidenceResponse = await fetch(`${baseUrl}/api/check-in/${created.id}/evidencias`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        evidencias: [
          {
            url: 'https://storage.example.com/habitacion-101-general.png',
            descripcion: 'Vista panorámica',
          },
        ],
      }),
    });

    expect(jsonEvidenceResponse.status).toBe(201);
    const jsonEvidences = (await jsonEvidenceResponse.json()) as EvidenciaCheckIn[];
    expect(jsonEvidences).toHaveLength(1);
    expect(jsonEvidences[0].url).toBe('https://storage.example.com/habitacion-101-general.png');

    // Retrieve complete check-in with inventory and all attached evidences
    const getResponse = await fetch(`${baseUrl}/api/check-in/${created.id}`, {
      headers: authHeaders(),
    });
    expect(getResponse.status).toBe(200);
    const fetched = (await getResponse.json()) as CheckIn;
    expect(fetched.id).toBe(created.id);
    expect(fetched.estudianteId).toBe('est-2026-001');
    expect(fetched.fechaIngreso).toBe('2026-11-29T14:30:00.000Z');
    expect(fetched.elementos).toHaveLength(2);
    expect(fetched.evidencias).toHaveLength(2);
  });

  it('returns 400 for invalid check-in payloads and invalid UUID params', async () => {
    const invalidCreate = await fetch(`${baseUrl}/api/check-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        estudianteId: '   ',
        habitacionId: 'hab-101',
        fechaIngreso: 'not-a-date',
        elementos: [],
      }),
    });
    expect(invalidCreate.status).toBe(400);

    const invalidUuid = await fetch(`${baseUrl}/api/check-in/invalid-uuid`, {
      headers: authHeaders(),
    });
    expect(invalidUuid.status).toBe(400);
  });

  it('returns 404 when querying or attaching evidences to a non-existent check-in', async () => {
    const missingId = randomUUID();

    const getMissing = await fetch(`${baseUrl}/api/check-in/${missingId}`, {
      headers: authHeaders(),
    });
    expect(getMissing.status).toBe(404);

    const postMissing = await fetch(`${baseUrl}/api/check-in/${missingId}/evidencias`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ url: 'https://storage.example.com/foto.jpg' }),
    });
    expect(postMissing.status).toBe(404);
  });

  it('rejects non-image uploads, empty evidence requests, and mismatched elementoId', async () => {
    const createResponse = await fetch(`${baseUrl}/api/check-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        estudianteId: 'est-2026-002',
        habitacionId: 'hab-102',
        fechaIngreso: '2026-11-29',
        elementos: [{ nombre: 'Colchón', estado: 'bueno' }],
      }),
    });
    const created = (await createResponse.json()) as CheckIn;

    const emptyRequest = await fetch(`${baseUrl}/api/check-in/${created.id}/evidencias`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({}),
    });
    expect(emptyRequest.status).toBe(400);

    const wrongElement = await fetch(`${baseUrl}/api/check-in/${created.id}/evidencias`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        url: 'https://storage.example.com/foto.jpg',
        elementoId: randomUUID(),
      }),
    });
    expect(wrongElement.status).toBe(400);

    const formData = new FormData();
    formData.append(
      'evidencias',
      new Blob([Buffer.from('%PDF-1.4')], { type: 'application/pdf' }),
      'documento.pdf',
    );

    const invalidFile = await fetch(`${baseUrl}/api/check-in/${created.id}/evidencias`, {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
    });
    expect(invalidFile.status).toBe(400);
  });
});
