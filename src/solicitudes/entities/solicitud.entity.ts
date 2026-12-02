import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { EstadoSolicitud } from '../enums/estado-solicitud.enum';

@Entity('solicitudes')
export class Solicitud {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ length: 18 })
  radicado!: string;

  @Column({ length: 100 })
  nombres!: string;

  @Column({ length: 100 })
  apellidos!: string;

  @Index({ unique: true })
  @Column({ name: 'numero_documento', length: 30 })
  numeroDocumento!: string;

  @Column({ length: 150 })
  correo!: string;

  @Column({ length: 30 })
  telefono!: string;

  @Column({ name: 'programa_academico', length: 150 })
  programaAcademico!: string;

  @Column({ length: 150 })
  universidad!: string;

  @Column({ type: 'enum', enum: EstadoSolicitud, default: EstadoSolicitud.PENDIENTE })
  estado!: EstadoSolicitud;

  @Column({ name: 'motivo_cancelacion', type: 'varchar', length: 500, nullable: true })
  motivoCancelacion!: string | null;

  @Column({ name: 'fecha_cancelacion', type: 'datetime', precision: 6, nullable: true })
  fechaCancelacion!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
