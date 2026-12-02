import { ApiProperty } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('tickets_mantenimiento')
export class TicketMantenimiento {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty()
  @Column({ type: 'varchar', length: 180 })
  ubicacion!: string;

  @ApiProperty()
  @Column({ type: 'text' })
  descripcion!: string;

  @ApiProperty()
  @Column({ type: 'varchar', length: 40 })
  prioridad!: string;

  @ApiProperty({ enum: ['pendiente', 'en_proceso', 'solucionado'] })
  @Column({ type: 'varchar', length: 30, default: 'pendiente' })
  estado!: string;

  @ApiProperty({ nullable: true })
  @Column({ name: 'reportado_por_id', type: 'varchar', length: 36, nullable: true })
  reportadoPorId!: string | null;

  @ApiProperty({ nullable: true })
  @Column({ name: 'motivo_sin_evidencia', type: 'text', nullable: true })
  motivoSinEvidencia!: string | null;

  @ApiProperty({ nullable: true })
  @Column({ name: 'evidencia_url', type: 'varchar', length: 500, nullable: true })
  evidenciaUrl!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt!: Date;
}
