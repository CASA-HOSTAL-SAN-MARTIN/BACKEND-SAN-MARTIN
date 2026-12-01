import {
  ExecutionContext,
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AddressInfo } from 'net';
import { AsignacionCama } from '../../src/asignaciones/entities/asignacion-cama.entity';
import { JwtAuthGuard } from '../../src/auth/guards/jwt-auth.guard';
import { Beca } from '../../src/becas/entities/beca.entity';
import { Cama } from '../../src/camas/entities/cama.entity';
import { Habitacion } from '../../src/camas/entities/habitacion.entity';
import { EstadoCama } from '../../src/camas/enums/estado-cama.enum';
import { Role } from '../../src/common/enums/roles.enum';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { Contrato } from '../../src/contratos/entities/contrato.entity';
import { EstadoContrato } from '../../src/contratos/enums/estado-contrato.enum';
import {
  InformeConvivenciaDto,
  InformeMantenimientoDto,
  InformeOcupacionDto,
  InformePagosDto,
} from '../../src/informes/dto/informes-response.dto';
import { InformesModule } from '../../src/informes/informes.module';
import { ReporteMantenimiento } from '../../src/mantenimiento/entities/reporte-mantenimiento.entity';
import { EstadoMantenimiento } from '../../src/mantenimiento/enums/estado-mantenimiento.enum';
import { Pago } from '../../src/pagos/entities/pago.entity';
import { MetodoPago } from '../../src/pagos/enums/metodo-pago.enum';
import { TipoPago } from '../../src/pagos/enums/tipo-pago.enum';
import { ReporteDano } from '../../src/reportes-danos/entities/reporte-dano.entity';

describe('Informes Consolidados API (Integration)', () => {
  let app: INestApplication;
  let baseUrl: string;

  const authHeaders = (role: Role = Role.ADMIN_SISTEMA): Record<string, string> => ({
    Authorization: `Bearer test-token-${role}`,
    'x-test-role': role,
  });

  beforeAll(async () => {
    const habitaciones: Habitacion[] = [
      { id: 'hab-1', numero: 1 },
      { id: 'hab-2', numero: 2 },
    ];
    const camas: Cama[] = [
      { id: 'cama-1', habitacionId: 'hab-1', estado: EstadoCama.OCUPADO } as Cama,
      { id: 'cama-2', habitacionId: 'hab-2', estado: EstadoCama.DISPONIBLE } as Cama,
    ];
    const asignaciones: AsignacionCama[] = [
      {
        id: 'asig-1',
        estudianteId: 'est-1',
        camaId: 'cama-1',
        fechaAsignacion: new Date('2026-11-10T10:00:00.000Z'),
        fechaFinalizacion: null,
        createdAt: new Date('2026-11-10T10:00:00.000Z'),
      },
    ];
    const pagos: Pago[] = [
      {
        id: 'pago-1',
        residenteId: 'res-1',
        tipo: TipoPago.MENSUALIDAD,
        monto: 350000,
        fechaPago: '2026-11-05',
        metodoPago: MetodoPago.TRANSFERENCIA,
        referencia: 'TRF-01',
        observaciones: null,
        createdAt: new Date('2026-11-05T10:00:00.000Z'),
        updatedAt: new Date('2026-11-05T10:00:00.000Z'),
      },
    ];
    const contratos: Contrato[] = [
      {
        id: 'con-1',
        residenteId: 'res-1',
        fechaInicio: '2026-11-01',
        fechaFin: null,
        valorMensual: 350000,
        estado: EstadoContrato.ACTIVO,
        observaciones: null,
        createdAt: new Date('2026-11-01T10:00:00.000Z'),
        updatedAt: new Date('2026-11-01T10:00:00.000Z'),
      },
    ];
    const becas: Beca[] = [
      {
        id: 'beca-1',
        residenteId: 'res-1',
        tipoBeca: 'Beca bienestar',
        montoMensual: 100000,
        entidadFinanciadora: 'Universidad del Otún',
        createdAt: new Date('2026-11-01T10:00:00.000Z'),
        updatedAt: new Date('2026-11-01T10:00:00.000Z'),
      },
    ];
    const danos: ReporteDano[] = [
      {
        id: 'dano-1',
        habitacionId: 'hab-1',
        descripcion: 'Puerta desajustada en habitación 1',
        fechaReporte: new Date('2026-11-15T09:00:00.000Z'),
      } as ReporteDano,
    ];
    const mantenimientos: ReporteMantenimiento[] = [
      {
        id: 'mant-1',
        reporteDanoId: 'dano-1',
        descripcion: 'Ajuste de bisagras',
        ubicacion: 'Habitación 1',
        estado: EstadoMantenimiento.EN_PROCESO,
        historial: [],
        createdAt: new Date('2026-11-16T09:00:00.000Z'),
        updatedAt: new Date('2026-11-16T09:00:00.000Z'),
      },
    ];

    const moduleRef = await Test.createTestingModule({
      imports: [InformesModule],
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
              : Role.ADMIN_SISTEMA;
          req.user = { id: 'test-user-1', roles: [role] };
          return true;
        },
      })
      .overrideProvider(getRepositoryToken(Habitacion))
      .useValue({ find: async () => habitaciones })
      .overrideProvider(getRepositoryToken(Cama))
      .useValue({ find: async () => camas })
      .overrideProvider(getRepositoryToken(AsignacionCama))
      .useValue({ find: async () => asignaciones })
      .overrideProvider(getRepositoryToken(Pago))
      .useValue({ find: async () => pagos })
      .overrideProvider(getRepositoryToken(Contrato))
      .useValue({ find: async () => contratos })
      .overrideProvider(getRepositoryToken(Beca))
      .useValue({ find: async () => becas })
      .overrideProvider(getRepositoryToken(ReporteDano))
      .useValue({ find: async () => danos })
      .overrideProvider(getRepositoryToken(ReporteMantenimiento))
      .useValue({ find: async () => mantenimientos })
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
  });

  it('enforces authentication and per-report roles', async () => {
    const unauth = await fetch(`${baseUrl}/api/informes/ocupacion`);
    expect(unauth.status).toBe(401);

    const forbiddenForPagos = await fetch(`${baseUrl}/api/informes/pagos`, {
      headers: authHeaders(Role.TECNICO_MANTENIMIENTO),
    });
    expect(forbiddenForPagos.status).toBe(403);

    const allowedContabilidad = await fetch(`${baseUrl}/api/informes/pagos`, {
      headers: authHeaders(Role.CONTABILIDAD),
    });
    expect(allowedContabilidad.status).toBe(200);
  });

  it('returns consolidated reports for ocupacion, pagos, convivencia, and mantenimiento with filters', async () => {
    const ocupacionRes = await fetch(
      `${baseUrl}/api/informes/ocupacion?habitacionId=hab-1&soloActivas=true`,
      { headers: authHeaders(Role.MONITORA) },
    );
    expect(ocupacionRes.status).toBe(200);
    const ocupacion = (await ocupacionRes.json()) as InformeOcupacionDto;
    expect(ocupacion.resumen).toMatchObject({
      totalHabitaciones: 1,
      totalCamas: 1,
      camasOcupadas: 1,
      asignacionesActivas: 1,
    });

    const pagosRes = await fetch(
      `${baseUrl}/api/informes/pagos?residenteId=res-1&fechaInicio=2026-11-01&fechaFin=2026-11-30`,
      { headers: authHeaders(Role.CONTABILIDAD) },
    );
    expect(pagosRes.status).toBe(200);
    const pagos = (await pagosRes.json()) as InformePagosDto;
    expect(pagos.resumen).toMatchObject({
      totalRegistrosPagos: 1,
      totalRecaudado: 350000,
      totalContratos: 1,
      totalBecas: 1,
    });

    const convivenciaRes = await fetch(
      `${baseUrl}/api/informes/convivencia?busqueda=puerta`,
      { headers: authHeaders(Role.COORDINACION_BIENESTAR) },
    );
    expect(convivenciaRes.status).toBe(200);
    const convivencia = (await convivenciaRes.json()) as InformeConvivenciaDto;
    expect(convivencia.resumen.totalReportesDanos).toBe(1);

    const mantenimientoRes = await fetch(
      `${baseUrl}/api/informes/mantenimiento?estado=en_proceso`,
      { headers: authHeaders(Role.TECNICO_MANTENIMIENTO) },
    );
    expect(mantenimientoRes.status).toBe(200);
    const mantenimiento = (await mantenimientoRes.json()) as InformeMantenimientoDto;
    expect(mantenimiento.resumen).toMatchObject({
      totalReportesMantenimiento: 1,
      enProceso: 1,
    });
  });

  it('rejects invalid filters and inverted date ranges with 400', async () => {
    const badEnum = await fetch(`${baseUrl}/api/informes/ocupacion?estadoCama=roto`, {
      headers: authHeaders(),
    });
    expect(badEnum.status).toBe(400);

    const invertedRange = await fetch(
      `${baseUrl}/api/informes/mantenimiento?fechaInicio=2026-12-10&fechaFin=2026-12-01`,
      { headers: authHeaders() },
    );
    expect(invertedRange.status).toBe(400);
  });
});
