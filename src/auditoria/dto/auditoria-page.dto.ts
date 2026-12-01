import { ApiProperty } from "@nestjs/swagger";
import { HistorialAuditoria } from "../entities/historial-auditoria.entity";

export class AuditoriaPageDto {
  @ApiProperty({ type: [HistorialAuditoria] })
  items!: HistorialAuditoria[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  offset!: number;
}
