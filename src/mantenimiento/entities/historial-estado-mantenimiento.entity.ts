import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { EstadoMantenimiento } from '../enums/estado-mantenimiento.enum';
import { ReporteMantenimiento } from './reporte-mantenimiento.entity';

@Entity('mantenimiento_historial_estados')
@Index(['reporteId'])
export class HistorialEstadoMantenimiento {
  @ApiProperty({ example: '1a2b3c4d-5e6f-7081-92a3-b4c5d6e7f809' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: '7d7f2d8a-5f77-4a4d-9f4b-4fd8b5ca1122' })
  @Column({ name: 'reporte_id', type: 'varchar', length: 36 })
  reporteId!: string;

  @ApiPropertyOptional({ enum: EstadoMantenimiento, nullable: true })
  @Column({
    name: 'estado_anterior',
    type: 'enum',
    enum: EstadoMantenimiento,
    nullable: true,
  })
  estadoAnterior!: EstadoMantenimiento | null;

  @ApiProperty({ enum: EstadoMantenimiento })
  @Column({
    name: 'estado_nuevo',
    type: 'enum',
    enum: EstadoMantenimiento,
  })
  estadoNuevo!: EstadoMantenimiento;

  @ApiPropertyOptional({ example: 'Se asignó técnico para revisión', nullable: true })
  @Column({ type: 'varchar', length: 500, nullable: true })
  observacion!: string | null;

  @ApiPropertyOptional({ example: 'usuario-admin-id', nullable: true })
  @Column({ name: 'actualizado_por', type: 'varchar', length: 36, nullable: true })
  actualizadoPor!: string | null;

  @ManyToOne(() => ReporteMantenimiento, (reporte) => reporte.historial, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reporte_id' })
  reporte?: ReporteMantenimiento;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;
}
