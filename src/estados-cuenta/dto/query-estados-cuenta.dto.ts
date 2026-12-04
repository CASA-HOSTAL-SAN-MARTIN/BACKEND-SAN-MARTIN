import { IsIn, IsOptional, IsString } from 'class-validator';

const ESTADOS_MORA = ['al_dia', 'pendiente', 'en_mora', 'acuerdo_pago', 'becado'] as const;

export class QueryEstadosCuentaDto {
  @IsOptional()
  @IsIn(ESTADOS_MORA)
  estadoMora?: (typeof ESTADOS_MORA)[number];

  @IsOptional()
  @IsString()
  search?: string;
}
