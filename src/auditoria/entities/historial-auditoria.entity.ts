import { ApiProperty } from "@nestjs/swagger";
import {
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Column,
} from "typeorm";
import { OperacionAuditoria } from "../enums/operacion-auditoria.enum";

@Entity("historial_auditoria")
@Index("idx_auditoria_fecha_id", ["fecha", "id"])
@Index("idx_auditoria_usuario_fecha", ["usuarioId", "fecha"])
@Index("idx_auditoria_recurso_fecha", ["recurso", "fecha"])
export class HistorialAuditoria {
  @PrimaryGeneratedColumn("uuid")
  @ApiProperty()
  id!: string;

  @Column({ name: "usuario_id", type: "varchar", length: 36 })
  @ApiProperty()
  usuarioId!: string;

  @Column({
    type: "enum",
    enum: OperacionAuditoria,
  })
  @ApiProperty({ enum: OperacionAuditoria })
  operacion!: OperacionAuditoria;

  @Column({ type: "varchar", length: 50 })
  @ApiProperty()
  recurso!: string;

  @Column({ name: "recurso_id", type: "varchar", length: 36 })
  @ApiProperty()
  recursoId!: string;

  @CreateDateColumn({ type: "datetime", precision: 6 })
  @ApiProperty()
  fecha!: Date;
}
