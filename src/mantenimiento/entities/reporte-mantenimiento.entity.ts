import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { EstadoMantenimiento } from '../enums/estado-mantenimiento.enum';
import { HistorialEstadoMantenimiento } from './historial-estado-mantenimiento.entity';

@Entity('mantenimiento_reportes')
@Index(['reporteDanoId'])
@Index(['estado'])
export class ReporteMantenimiento {
  @ApiProperty({ example: '7d7f2d8a-5f77-4a4d-9f4b-4fd8b5ca1122' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: '9f4a2b1c-3d4e-5f6a-7b8c-9d0e1f2a3b4c' })
  @Column({ name: 'reporte_dano_id', type: 'varchar', length: 36 })
  reporteDanoId!: string;

  @ApiPropertyOptional({ example: 'Hab. 204 - fuga en ducha', nullable: true })
  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion!: string | null;

  @ApiPropertyOptional({ example: 'Habitación 204', nullable: true })
  @Column({ type: 'varchar', length: 120, nullable: true })
  ubicacion!: string | null;

  @ApiProperty({ enum: EstadoMantenimiento, example: EstadoMantenimiento.PENDIENTE })
  @Column({
    type: 'enum',
    enum: EstadoMantenimiento,
    default: EstadoMantenimiento.PENDIENTE,
  })
  estado!: EstadoMantenimiento;

  @ApiProperty({ type: () => HistorialEstadoMantenimiento, isArray: true })
  @OneToMany(() => HistorialEstadoMantenimiento, (historial) => historial.reporte, {
    cascade: ['insert'],
  })
  historial!: HistorialEstadoMantenimiento[];

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt!: Date;
}
