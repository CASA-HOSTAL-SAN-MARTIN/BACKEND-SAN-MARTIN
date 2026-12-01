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
import { AddressInfo } from 'net';
import { JwtAuthGuard } from '../../src/auth/guards/jwt-auth.guard';
import { Beca } from '../../src/becas/entities/beca.entity';
import { Role } from '../../src/common/enums/roles.enum';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { Contrato } from '../../src/contratos/entities/contrato.entity';
import { EstadoContrato } from '../../src/contratos/enums/estado-contrato.enum';
import {
  EstadoCuentaResidenteDto,
  EstadoPagosResidenteDto,
  SaldosResidenteDto,
} from '../../src/pagos/dto/estado-cuenta-response.dto';
import { Pago } from '../../src/pagos/entities/pago.entity';
import {
  EstadoPagoResidente,
  EstadoPeriodoPago,
} from '../../src/pagos/enums/estado-pago-residente.enum';
import { PagosModule } from '../../src/pagos/pagos.module';

describe('Estado de Cuenta, Saldos y Estado de Pagos API (Integration)', () => {
  let app: INestApplication;
  let baseUrl: string;
  const pagosStore: Pago[] = [];
  const contratosStore: Contrato[] = [];
  const becasStore: Beca[] = [];

  const authHeaders = (role: Role = Role.CONTABILIDAD): Record<string, string> => ({
    Authorization: `Bearer test-token-${role}`,
    'x-test-role': role,
  });

  beforeAll(async () => {
    const pagoRepoMock = {
      create: (data: Partial<Pago>): Pago => ({ ...(data as Pago) }),
      save: async (entity: Pago): Promise<Pago> => {
        const now = new Date();
        const saved: Pago = {
          ...entity,
          id: entity.id ?? randomUUID(),
          createdAt: entity.createdAt ?? now,
          updatedAt: now,
        };
        pagosStore.push(saved);
        return saved;
      },
      find: async (options?: { where?: { residenteId?: string; tipo?: string } }): Promise<Pago[]> =>
        pagosStore
          .filter((item) => {
            if (options?.where?.residenteId && item.residenteId !== options.where.residenteId) {
              return false;
            }
            if (options?.where?.tipo && item.tipo !== options.where.tipo) {
              return false;
            }
            return true;
          })
          .sort((a, b) => b.fechaPago.localeCompare(a.fechaPago)),
      findOne: async (options: { where: { id: string } }): Promise<Pago | null> =>
        pagosStore.find((item) => item.id === options.where.id) ?? null,
    };

    const contratoRepoMock = {
      find: async (options?: { where?: { residenteId?: string } }): Promise<Contrato[]> =>
        contratosStore.filter(
          (item) => !options?.where?.residenteId || item.residenteId === options.where.residenteId,
        ),
    };

    const becaRepoMock = {
      find: async (options?: { where?: { residenteId?: string } }): Promise<Beca[]> =>
        becasStore.filter(
          (item) => !options?.where?.residenteId || item.residenteId === options.where.residenteId,
        ),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [PagosModule],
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
              : Role.CONTABILIDAD;
          req.user = { id: 'test-user-1', roles: [role] };
          return true;
        },
      })
      .overrideProvider(getRepositoryToken(Pago))
      .useValue(pagoRepoMock)
      .overrideProvider(getRepositoryToken(Contrato))
      .useValue(contratoRepoMock)
      .overrideProvider(getRepositoryToken(Beca))
      .useValue(becaRepoMock)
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

  beforeEach(() => {
    pagosStore.length = 0;
    contratosStore.length = 0;
    becasStore.length = 0;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('requires authentication and authorized roles on resident account endpoints', async () => {
    const noAuth = await fetch(`${baseUrl}/api/residentes/res-1/saldos`);
    expect(noAuth.status).toBe(401);

    const forbidden = await fetch(`${baseUrl}/api/residentes/res-1/estado-cuenta`, {
      headers: authHeaders(Role.MONITORA),
    });
    expect(forbidden.status).toBe(403);
  });

  it('returns 400 for invalid query parameters', async () => {
    const badDate = await fetch(`${baseUrl}/api/residentes/res-1/saldos?fechaCorte=invalida`, {
      headers: authHeaders(),
    });
    expect(badDate.status).toBe(400);

    const badDueDay = await fetch(
      `${baseUrl}/api/residentes/res-1/estado-pagos?diaVencimiento=99`,
      { headers: authHeaders() },
    );
    expect(badDueDay.status).toBe(400);
  });

  it('computes balances, payment statuses, delinquency, and account statement from stored payments, contracts, and scholarships', async () => {
    const residenteId = 'res-2026-01';
    contratosStore.push({
      id: 'contrato-1',
      residenteId,
      fechaInicio: '2026-10-01',
      fechaFin: null,
      valorMensual: 400000,
      estado: EstadoContrato.ACTIVO,
      observaciones: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    becasStore.push({
      id: 'beca-1',
      residenteId,
      tipoBeca: 'Beca bienestar',
      montoMensual: 100000,
      entidadFinanciadora: 'Universidad del Otún',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const pagoRes = await fetch(`${baseUrl}/api/pagos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        residenteId,
        monto: 300000,
        fechaPago: '2026-10-04',
        referencia: 'PAG-1001',
      }),
    });
    expect(pagoRes.status).toBe(201);

    const depRes = await fetch(`${baseUrl}/api/depositos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        residenteId,
        monto: 150000,
        fechaPago: '2026-10-01',
        referencia: 'DEP-1001',
      }),
    });
    expect(depRes.status).toBe(201);

    // Coexistence check with Issue 8 endpoint
    const pagosListRes = await fetch(`${baseUrl}/api/residentes/${residenteId}/pagos`, {
      headers: authHeaders(),
    });
    expect(pagosListRes.status).toBe(200);
    expect((await pagosListRes.json()) as Pago[]).toHaveLength(2);

    // Query saldos
    const saldosRes = await fetch(
      `${baseUrl}/api/residentes/${residenteId}/saldos?fechaCorte=2026-12-01`,
      { headers: authHeaders() },
    );
    expect(saldosRes.status).toBe(200);
    const saldos = (await saldosRes.json()) as SaldosResidenteDto;
    expect(saldos).toMatchObject({
      residenteId,
      fechaCorte: '2026-12-01',
      totalCargosBrutos: 1200000,
      totalDescuentosBeca: 300000,
      totalObligaciones: 900000,
      totalPagadoMensualidad: 300000,
      totalDepositos: 150000,
      totalPagado: 450000,
      saldoPendiente: 600000,
      saldoEnMora: 300000,
      saldoAFavor: 0,
      tieneMora: true,
      periodosEnMora: 1,
      estadoGeneral: EstadoPagoResidente.EN_MORA,
    });

    // Query estado-pagos with diaVencimiento already passed on 2026-12-06
    const estadoPagosRes = await fetch(
      `${baseUrl}/api/residentes/${residenteId}/estado-pagos?fechaCorte=2026-12-06&diaVencimiento=5`,
      { headers: authHeaders() },
    );
    expect(estadoPagosRes.status).toBe(200);
    const estadoPagos = (await estadoPagosRes.json()) as EstadoPagosResidenteDto;
    expect(estadoPagos.periodosEnMora).toBe(2);
    expect(estadoPagos.saldoEnMora).toBe(600000);
    expect(estadoPagos.pagosRegistrados).toHaveLength(2);
    expect(estadoPagos.periodos.map((p) => p.estado)).toEqual([
      EstadoPeriodoPago.PAGADO,
      EstadoPeriodoPago.EN_MORA,
      EstadoPeriodoPago.EN_MORA,
    ]);

    // Query full estado-cuenta
    const cuentaRes = await fetch(
      `${baseUrl}/api/residentes/${residenteId}/estado-cuenta?fechaCorte=2026-12-01`,
      { headers: authHeaders() },
    );
    expect(cuentaRes.status).toBe(200);
    const cuenta = (await cuentaRes.json()) as EstadoCuentaResidenteDto;
    expect(cuenta.contratos).toHaveLength(1);
    expect(cuenta.becas).toHaveLength(1);
    expect(cuenta.periodos).toHaveLength(3);
    expect(cuenta.pagosRegistrados).toHaveLength(2);
    expect(cuenta.resumenSaldos.saldoPendiente).toBe(600000);
  });
});
