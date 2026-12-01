import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ConsultaEstadoPagosDto {
  @ApiPropertyOptional({
    description: 'Fecha de corte para calcular obligaciones y mora (YYYY-MM-DD)',
    example: '2026-12-01',
  })
  @IsOptional()
  @IsDateString()
  fechaCorte?: string;

  @ApiPropertyOptional({
    description:
      'Día límite de pago del mes vigente (1-31) a partir del cual el periodo actual se considera en mora',
    example: 5,
    minimum: 1,
    maximum: 31,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(31)
  diaVencimiento?: number;
}
