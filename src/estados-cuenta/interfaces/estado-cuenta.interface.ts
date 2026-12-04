export type EstadoMora =
  | 'al_dia'
  | 'pendiente'
  | 'en_mora'
  | 'acuerdo_pago'
  | 'becado';

export type TipoObligacion = 'mensualidad' | 'deposito' | 'danio_inventario' | 'otro';

export type EstadoObligacion = 'pagado' | 'parcial' | 'pendiente' | 'vencido';

export interface ObligacionDetalle {
  id: string;
  concepto: string;
  tipo: TipoObligacion;
  periodo?: string;
  fechaEmision: string;
  fechaVencimiento: string;
  montoTotal: number;
  montoPagado: number;
  saldoPendiente: number;
  diasMora: number;
  estado: EstadoObligacion;
  observaciones?: string;
}

export interface AbonoRealizado {
  id: string;
  fecha: string;
  monto: number;
  metodoPago: string;
  referencia: string;
  obligacionId?: string;
  comprobanteUrl?: string | null;
}

export interface AcuerdoPagoDto {
  id: string;
  fechaAcuerdo: string;
  fechaCompromiso: string;
  montoCompromiso: number;
  observaciones: string;
  registradoPor: string;
  cumplido: boolean;
}

export interface EstadoCuentaResidenteDto {
  id: string;
  residenteId: string;
  residenteNombre: string;
  numeroDocumento: string;
  correo?: string;
  telefono?: string;
  habitacion?: string;
  cama?: string;
  esBecado?: boolean;
  estadoMora: EstadoMora;
  totalFacturado: number;
  totalPagado: number;
  saldoTotalPendiente: number;
  montoEnMora: number;
  diasMoraMaximo: number;
  fechaCorte: string;
  obligaciones: ObligacionDetalle[];
  abonosRecientes: AbonoRealizado[];
  acuerdosPago?: AcuerdoPagoDto[];
}

export interface ResumenCarteraDto {
  carteraTotalPendiente: number;
  totalMontoMora: number;
  residentesEnMoraCount: number;
  residentesAlDiaCount: number;
  residentesPendientesCount: number;
  totalResidentes: number;
}
