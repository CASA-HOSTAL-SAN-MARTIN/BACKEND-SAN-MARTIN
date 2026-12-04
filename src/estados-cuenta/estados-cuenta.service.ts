import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AsignacionCama } from '../asignaciones/entities/asignacion-cama.entity';
import { Aspirante } from '../aspirantes/entities/aspirante.entity';
import { Beca } from '../becas/entities/beca.entity';
import { Cama } from '../camas/entities/cama.entity';
import { Habitacion } from '../camas/entities/habitacion.entity';
import { Contrato } from '../contratos/entities/contrato.entity';
import { EstadoContrato } from '../contratos/enums/estado-contrato.enum';
import { Pago } from '../pagos/entities/pago.entity';
import { TipoPago } from '../pagos/enums/tipo-pago.enum';
import { CreateAcuerdoPagoDto } from './dto/create-acuerdo-pago.dto';
import { QueryEstadosCuentaDto } from './dto/query-estados-cuenta.dto';
import { AcuerdoPago } from './entities/acuerdo-pago.entity';
import {
  AbonoRealizado,
  AcuerdoPagoDto,
  EstadoCuentaResidenteDto,
  EstadoMora,
  EstadoObligacion,
  ObligacionDetalle,
  ResumenCarteraDto,
} from './interfaces/estado-cuenta.interface';

type ResidenteBase = {
  residenteId: string;
  residenteNombre: string;
  numeroDocumento: string;
  correo?: string;
  telefono?: string;
  habitacion?: string;
  cama?: string;
};

@Injectable()
export class EstadosCuentaService implements OnModuleInit {
  private readonly logger = new Logger(EstadosCuentaService.name);

  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(AcuerdoPago)
    private readonly acuerdosRepository: Repository<AcuerdoPago>,
    @InjectRepository(Pago)
    private readonly pagosRepository: Repository<Pago>,
    @InjectRepository(Contrato)
    private readonly contratosRepository: Repository<Contrato>,
    @InjectRepository(Beca)
    private readonly becasRepository: Repository<Beca>,
    @InjectRepository(AsignacionCama)
    private readonly asignacionesRepository: Repository<AsignacionCama>,
    @InjectRepository(Aspirante)
    private readonly aspirantesRepository: Repository<Aspirante>,
    @InjectRepository(Cama)
    private readonly camasRepository: Repository<Cama>,
    @InjectRepository(Habitacion)
    private readonly habitacionesRepository: Repository<Habitacion>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureAcuerdosPagoTable();
  }

  private async ensureAcuerdosPagoTable(): Promise<void> {
    // El proyecto usa synchronize:false y no tiene migraciones; creamos la tabla de forma idempotente.
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS acuerdos_pago (
        id varchar(36) NOT NULL,
        residente_id varchar(36) NOT NULL,
        fecha_acuerdo date NOT NULL,
        fecha_compromiso date NOT NULL,
        monto_compromiso int unsigned NOT NULL,
        observaciones varchar(500) NULL,
        registrado_por varchar(150) NULL,
        cumplido tinyint(1) NOT NULL DEFAULT 0,
        created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        INDEX idx_acuerdos_pago_residente_fecha (residente_id, fecha_acuerdo)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    this.logger.log('Tabla acuerdos_pago verificada/creada');
  }

  async findAll(query: QueryEstadosCuentaDto = {}): Promise<EstadoCuentaResidenteDto[]> {
    const estados = await this.buildEstados();
    let result = estados;

    if (query.estadoMora) {
      result = result.filter((e) => e.estadoMora === query.estadoMora);
    }

    if (query.search?.trim()) {
      const term = this.normalize(query.search);
      result = result.filter((e) => {
        const haystack = this.normalize(
          [e.residenteNombre, e.numeroDocumento, e.habitacion, e.cama].filter(Boolean).join(' '),
        );
        return haystack.includes(term);
      });
    }

    return result;
  }

  async findOne(id: string): Promise<EstadoCuentaResidenteDto> {
    const estados = await this.buildEstados();
    const found = estados.find((e) => e.id === id || e.residenteId === id);
    if (!found) throw new NotFoundException('Estado de cuenta no encontrado');
    return found;
  }

  async findByDocumento(numeroDocumento: string): Promise<EstadoCuentaResidenteDto> {
    const estados = await this.buildEstados();
    const needle = this.normalizeDoc(numeroDocumento);
    const found = estados.find((e) => this.normalizeDoc(e.numeroDocumento) === needle);
    if (!found) throw new NotFoundException('Estado de cuenta no encontrado para el documento indicado');
    return found;
  }

  async getResumen(): Promise<ResumenCarteraDto> {
    const estados = await this.buildEstados();
    const resumen: ResumenCarteraDto = {
      carteraTotalPendiente: 0,
      totalMontoMora: 0,
      residentesEnMoraCount: 0,
      residentesAlDiaCount: 0,
      residentesPendientesCount: 0,
      totalResidentes: estados.length,
    };

    for (const e of estados) {
      resumen.carteraTotalPendiente += e.saldoTotalPendiente;
      resumen.totalMontoMora += e.montoEnMora;
      if (e.estadoMora === 'en_mora') resumen.residentesEnMoraCount += 1;
      if (e.estadoMora === 'al_dia' || e.estadoMora === 'becado') resumen.residentesAlDiaCount += 1;
      if (e.estadoMora === 'pendiente' || e.estadoMora === 'acuerdo_pago') resumen.residentesPendientesCount += 1;
    }

    return resumen;
  }

  async createAcuerdo(
    residenteId: string,
    dto: CreateAcuerdoPagoDto,
    registradoPor?: string,
  ): Promise<AcuerdoPagoDto> {
    const residenteExiste = await this.aspirantesRepository.exist({ where: { id: residenteId } });
    if (!residenteExiste) {
      // Permitir si existe en pagos/contratos/asignaciones
      const hasPago = await this.pagosRepository.exist({ where: { residenteId } });
      const hasContrato = await this.contratosRepository.exist({ where: { residenteId } });
      const hasAsignacion = await this.asignacionesRepository.exist({ where: { estudianteId: residenteId } });
      if (!hasPago && !hasContrato && !hasAsignacion) {
        throw new NotFoundException('Residente no encontrado');
      }
    }

    const fechaCompromiso = this.toDateOnly(dto.fechaCompromiso);
    if (!fechaCompromiso) throw new BadRequestException('fechaCompromiso inválida');

    const acuerdo = this.acuerdosRepository.create({
      residenteId,
      fechaAcuerdo: this.today(),
      fechaCompromiso,
      montoCompromiso: dto.montoCompromiso,
      observaciones: dto.observaciones?.trim() || null,
      registradoPor: dto.registradoPor?.trim() || registradoPor || null,
      cumplido: false,
    });

    const saved = await this.acuerdosRepository.save(acuerdo);
    return this.toAcuerdoDto(saved);
  }

  private async buildEstados(): Promise<EstadoCuentaResidenteDto[]> {
    const [asignaciones, aspirantes, camas, habitaciones, contratos, pagos, becas, acuerdos] =
      await Promise.all([
        this.asignacionesRepository.find({ order: { fechaAsignacion: 'DESC' } }),
        this.aspirantesRepository.find(),
        this.camasRepository.find(),
        this.habitacionesRepository.find(),
        this.contratosRepository.find({ order: { fechaInicio: 'DESC' } }),
        this.pagosRepository.find({ order: { fechaPago: 'ASC', createdAt: 'ASC' } }),
        this.becasRepository.find(),
        this.acuerdosRepository.find({ order: { fechaAcuerdo: 'DESC', createdAt: 'DESC' } }),
      ]);

    const aspiranteById = new Map(aspirantes.map((a) => [a.id, a]));
    const camaById = new Map(camas.map((c) => [c.id, c]));
    const habById = new Map(habitaciones.map((h) => [h.id, h]));

    const activeAsignacionByEstudiante = new Map<string, AsignacionCama>();
    for (const a of asignaciones) {
      if (a.fechaFinalizacion) continue;
      if (!activeAsignacionByEstudiante.has(a.estudianteId)) {
        activeAsignacionByEstudiante.set(a.estudianteId, a);
      }
    }

    const camasByHab = new Map<string, Cama[]>();
    for (const c of camas) {
      const arr = camasByHab.get(c.habitacionId) ?? [];
      arr.push(c);
      camasByHab.set(c.habitacionId, arr);
    }
    for (const arr of camasByHab.values()) arr.sort((a, b) => a.id.localeCompare(b.id));

    const residenteIds = new Set<string>();
    for (const a of asignaciones) if (!a.fechaFinalizacion) residenteIds.add(a.estudianteId);
    for (const c of contratos) residenteIds.add(c.residenteId);
    for (const p of pagos) residenteIds.add(p.residenteId);
    for (const b of becas) if (b.estudianteId) residenteIds.add(b.estudianteId);
    for (const ac of acuerdos) residenteIds.add(ac.residenteId);

    const bases: ResidenteBase[] = [];
    for (const residenteId of residenteIds) {
      const aspirante = aspiranteById.get(residenteId);
      const asig = activeAsignacionByEstudiante.get(residenteId);
      const cama = asig ? camaById.get(asig.camaId) : undefined;
      const hab = cama ? habById.get(cama.habitacionId) : undefined;
      const camasHab = cama ? camasByHab.get(cama.habitacionId) ?? [] : [];
      const camaIndex = cama ? camasHab.findIndex((x) => x.id === cama.id) : -1;
      const camaLabel = camaIndex >= 0 ? this.camaLabel(camaIndex) : undefined;

      const nombre =
        this.pickName(aspirante) ||
        this.nameFromAcuerdos(acuerdos.filter((x) => x.residenteId === residenteId)) ||
        `Residente ${residenteId.slice(0, 8)}`;
      const doc = this.pickDoc(aspirante) || residenteId;

      bases.push({
        residenteId,
        residenteNombre: nombre,
        numeroDocumento: doc,
        correo: (aspirante as any)?.correo ?? undefined,
        telefono: (aspirante as any)?.telefono ?? undefined,
        habitacion: hab ? String(hab.numero) : undefined,
        cama: camaLabel,
      });
    }

    // Solo residentes con alguna señal relevante; si no hay ninguno, devolver vacío.
    const pagosByResidente = this.groupBy(pagos, (p) => p.residenteId);
    const contratosByResidente = this.groupBy(contratos, (c) => c.residenteId);
    const becasByResidente = this.groupBy(becas, (b) => b.estudianteId || '');
    const becasByDocumento = this.groupBy(
      becas.filter((b) => b.numeroDocumento),
      (b) => this.normalizeDoc(b.numeroDocumento ?? ''),
    );
    const acuerdosByResidente = this.groupBy(acuerdos, (a) => a.residenteId);

    const today = this.today();
    const estados: EstadoCuentaResidenteDto[] = bases.map((base) => {
      const residentePagos = pagosByResidente.get(base.residenteId) ?? [];
      const residenteContratos = contratosByResidente.get(base.residenteId) ?? [];
      const residenteBecas = [
        ...(becasByResidente.get(base.residenteId) ?? []),
        ...(becasByDocumento.get(this.normalizeDoc(base.numeroDocumento)) ?? []),
      ].filter((b, i, arr) => arr.findIndex((x) => x.id === b.id) === i);
      const residenteAcuerdos = acuerdosByResidente.get(base.residenteId) ?? [];

      const becaActiva = this.findBecaActiva(residenteBecas, today);
      const canon = this.resolveCanon(residenteContratos);
      const becaCubreTodo = this.becaCubreTodo(becaActiva, canon);

      const obligaciones = becaCubreTodo
        ? []
        : this.buildObligaciones(base.residenteId, residenteContratos, residentePagos, today);

      const abonosRecientes = this.buildAbonos(residentePagos);

      const totalFacturado = obligaciones.reduce((s, o) => s + o.montoTotal, 0);
      const totalPagado = obligaciones.reduce((s, o) => s + o.montoPagado, 0);
      const saldoTotalPendiente = obligaciones.reduce((s, o) => s + o.saldoPendiente, 0);
      const montoEnMora = obligaciones
        .filter((o) => o.estado === 'vencido' && o.saldoPendiente > 0)
        .reduce((s, o) => s + o.saldoPendiente, 0);
      const diasMoraMaximo = obligaciones.reduce((m, o) => Math.max(m, o.diasMora), 0);

      const acuerdosDto = residenteAcuerdos.map((a) => this.toAcuerdoDto(a));
      const acuerdoVigente = acuerdosDto.find((a) => !a.cumplido);

      let estadoMora: EstadoMora;
      if (becaCubreTodo) {
        estadoMora = 'becado';
      } else if (montoEnMora > 0) {
        estadoMora = acuerdoVigente ? 'acuerdo_pago' : 'en_mora';
      } else if (saldoTotalPendiente > 0) {
        estadoMora = acuerdoVigente ? 'acuerdo_pago' : 'pendiente';
      } else {
        estadoMora = 'al_dia';
      }

      return {
        id: base.residenteId,
        residenteId: base.residenteId,
        residenteNombre: base.residenteNombre,
        numeroDocumento: base.numeroDocumento,
        correo: base.correo,
        telefono: base.telefono,
        habitacion: base.habitacion,
        cama: base.cama,
        esBecado: becaCubreTodo,
        estadoMora,
        totalFacturado,
        totalPagado,
        saldoTotalPendiente,
        montoEnMora,
        diasMoraMaximo,
        fechaCorte: today,
        obligaciones,
        abonosRecientes,
        acuerdosPago: acuerdosDto,
      };
    });

    return estados.sort((a, b) => {
      const rank: Record<EstadoMora, number> = {
        en_mora: 0,
        acuerdo_pago: 1,
        pendiente: 2,
        al_dia: 3,
        becado: 4,
      };
      const diff = rank[a.estadoMora] - rank[b.estadoMora];
      if (diff !== 0) return diff;
      return a.residenteNombre.localeCompare(b.residenteNombre, 'es');
    });
  }

  private buildObligaciones(
    residenteId: string,
    contratos: Contrato[],
    pagos: Pago[],
    today: string,
  ): ObligacionDetalle[] {
    const contratoActivo = contratos.find((c) => c.estado === EstadoContrato.ACTIVO) ?? contratos[0];
    if (!contratoActivo) return [];

    const canon = Number(contratoActivo.valorMensual ?? 0);
    if (!Number.isFinite(canon) || canon <= 0) {
      // Sin canon definido no generamos obligaciones ficticias.
      return this.buildObligacionesFromPagosOnly(residenteId, pagos, today);
    }

    const months = this.lastNMonths(12, today);
    const startMonth = this.toMonthKey(contratoActivo.fechaInicio);
    const endMonth = contratoActivo.fechaFin ? this.toMonthKey(contratoActivo.fechaFin) : null;

    const obligaciones: ObligacionDetalle[] = months
      .filter((m) => m >= startMonth && (!endMonth || m <= endMonth))
      .map((monthKey) => {
        const fechaEmision = `${monthKey}-01`;
        const fechaVencimiento = `${monthKey}-05`;
        const periodo = this.monthLabel(monthKey);
        const diasMora = this.diffDays(fechaVencimiento, today);
        return {
          id: `obl-men-${residenteId}-${monthKey}`,
          concepto: `Canon mensual ${periodo}`,
          tipo: 'mensualidad' as const,
          periodo,
          fechaEmision,
          fechaVencimiento,
          montoTotal: canon,
          montoPagado: 0,
          saldoPendiente: canon,
          diasMora: Math.max(0, diasMora),
          estado: 'pendiente' as EstadoObligacion,
        };
      });

    // Aplicar pagos de mensualidad a obligaciones más antiguas primero.
    const mensualidades = pagos
      .filter((p) => p.tipo === TipoPago.MENSUALIDAD)
      .sort((a, b) => this.compareDate(a.fechaPago, b.fechaPago) || a.createdAt.getTime() - b.createdAt.getTime());

    for (const pago of mensualidades) {
      let restante = Number(pago.monto ?? 0);
      if (!Number.isFinite(restante) || restante <= 0) continue;
      for (const obl of obligaciones) {
        if (restante <= 0) break;
        if (obl.saldoPendiente <= 0) continue;
        const applied = Math.min(obl.saldoPendiente, restante);
        obl.montoPagado += applied;
        obl.saldoPendiente -= applied;
        restante -= applied;
      }
      // Si sobra pago, no inventamos obligación; el excedente queda reflejado en abonos.
    }

    for (const obl of obligaciones) {
      obl.estado = this.resolveEstadoObligacion(obl, today);
      obl.diasMora = obl.estado === 'vencido' ? Math.max(0, this.diffDays(obl.fechaVencimiento, today)) : 0;
    }

    // Ordenar por periodo ascendente para lectura natural
    obligaciones.sort((a, b) => a.fechaVencimiento.localeCompare(b.fechaVencimiento));
    return obligaciones;
  }

  private buildObligacionesFromPagosOnly(
    residenteId: string,
    pagos: Pago[],
    today: string,
  ): ObligacionDetalle[] {
    // Fallback: si no hay canon, reflejamos mensualidades como obligaciones pagadas/informativas.
    return pagos
      .filter((p) => p.tipo === TipoPago.MENSUALIDAD)
      .map((p) => {
        const monthKey = this.toMonthKey(p.fechaPago);
        return {
          id: `obl-pago-${residenteId}-${p.id}`,
          concepto: `Mensualidad ${this.monthLabel(monthKey)}`,
          tipo: 'mensualidad' as const,
          periodo: this.monthLabel(monthKey),
          fechaEmision: p.fechaPago,
          fechaVencimiento: p.fechaPago,
          montoTotal: Number(p.monto ?? 0),
          montoPagado: Number(p.monto ?? 0),
          saldoPendiente: 0,
          diasMora: 0,
          estado: 'pagado' as EstadoObligacion,
        };
      });
  }

  private buildAbonos(pagos: Pago[]): AbonoRealizado[] {
    return [...pagos]
      .sort((a, b) => this.compareDate(b.fechaPago, a.fechaPago) || b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 20)
      .map((p) => ({
        id: p.id,
        fecha: p.fechaPago,
        monto: Number(p.monto ?? 0),
        metodoPago: String(p.metodoPago ?? ''),
        referencia: p.referencia ?? '',
        comprobanteUrl: null,
      }));
  }

  private resolveEstadoObligacion(obl: ObligacionDetalle, today: string): EstadoObligacion {
    if (obl.saldoPendiente <= 0) return 'pagado';
    const vencida = this.compareDate(obl.fechaVencimiento, today) < 0;
    if (vencida) return 'vencido';
    if (obl.montoPagado > 0) return 'parcial';
    return 'pendiente';
  }

  private findBecaActiva(becas: Beca[], today: string): Beca | null {
    for (const b of becas) {
      const inicio = this.toDateOnly(b.fechaInicio);
      const fin = this.toDateOnly(b.fechaFin);
      if (inicio && this.compareDate(inicio, today) > 0) continue;
      if (fin && this.compareDate(fin, today) < 0) continue;
      return b;
    }
    return null;
  }

  private resolveCanon(contratos: Contrato[]): number {
    const activo = contratos.find((c) => c.estado === EstadoContrato.ACTIVO) ?? contratos[0];
    const canon = Number(activo?.valorMensual ?? 0);
    return Number.isFinite(canon) && canon > 0 ? canon : 0;
  }

  private becaCubreTodo(beca: Beca | null, canon: number): boolean {
    if (!beca) return false;
    const pct = Number(beca.porcentajeCobertura ?? 0);
    const monto = Number(beca.montoMensual ?? 0);
    if (Number.isFinite(pct) && pct >= 100) return true;
    if (canon > 0 && Number.isFinite(monto) && monto >= canon) return true;
    return false;
  }

  private toAcuerdoDto(a: AcuerdoPago): AcuerdoPagoDto {
    return {
      id: a.id,
      fechaAcuerdo: this.toDateOnly(a.fechaAcuerdo) ?? '',
      fechaCompromiso: this.toDateOnly(a.fechaCompromiso) ?? '',
      montoCompromiso: Number(a.montoCompromiso ?? 0),
      observaciones: a.observaciones ?? '',
      registradoPor: a.registradoPor ?? '',
      cumplido: Boolean(a.cumplido),
    };
  }

  private pickName(a?: Aspirante | null): string {
    if (!a) return '';
    const anyA = a as any;
    return (
      String(anyA.nombreCompleto ?? '').trim() ||
      [anyA.nombres, anyA.apellidos].filter(Boolean).join(' ').trim() ||
      ''
    );
  }

  private pickDoc(a?: Aspirante | null): string {
    if (!a) return '';
    const anyA = a as any;
    return String(anyA.numDoc ?? anyA.numeroDocumento ?? '').trim();
  }

  private nameFromAcuerdos(acuerdos: AcuerdoPago[]): string {
    // No hay nombre en acuerdos; fallback vacío.
    void acuerdos;
    return '';
  }

  private camaLabel(index: number): string {
    const letter = String.fromCharCode(65 + (index % 26));
    const n = Math.floor(index / 26);
    return n === 0 ? letter : `${letter}${n + 1}`;
  }

  private lastNMonths(n: number, today: string): string[] {
    const [y, m] = today.slice(0, 7).split('-').map(Number);
    const out: string[] = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(y, m - 1 - i, 1));
      const yy = d.getUTCFullYear();
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
      out.push(`${yy}-${mm}`);
    }
    return out;
  }

  private toMonthKey(date: string | Date | null | undefined): string {
    const d = this.toDateOnly(date);
    if (!d) return '0000-00';
    return d.slice(0, 7);
  }

  private monthLabel(monthKey: string): string {
    const [y, m] = monthKey.split('-').map(Number);
    const months = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
    ];
    const name = months[(m || 1) - 1] ?? monthKey;
    return `${name} ${y}`;
  }

  private today(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private toDateOnly(value: string | Date | null | undefined): string | null {
    if (!value) return null;
    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) return null;
      const y = value.getFullYear();
      const m = String(value.getMonth() + 1).padStart(2, '0');
      const d = String(value.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    const s = String(value);
    const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return null;
    return this.toDateOnly(d);
  }

  private compareDate(a: string, b: string): number {
    const da = this.toDateOnly(a) ?? '';
    const db = this.toDateOnly(b) ?? '';
    if (da === db) return 0;
    return da < db ? -1 : 1;
  }

  private diffDays(fromDate: string, toDate: string): number {
    const a = this.toDateOnly(fromDate);
    const b = this.toDateOnly(toDate);
    if (!a || !b) return 0;
    const da = new Date(`${a}T00:00:00`);
    const db = new Date(`${b}T00:00:00`);
    const ms = db.getTime() - da.getTime();
    return Math.floor(ms / 86400000);
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  private normalizeDoc(value: string): string {
    return String(value ?? '').replace(/[^0-9a-zA-Z]/g, '').toLowerCase();
  }

  private groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
    const map = new Map<string, T[]>();
    for (const item of items) {
      const k = key(item);
      if (!k) continue;
      const arr = map.get(k) ?? [];
      arr.push(item);
      map.set(k, arr);
    }
    return map;
  }
}
