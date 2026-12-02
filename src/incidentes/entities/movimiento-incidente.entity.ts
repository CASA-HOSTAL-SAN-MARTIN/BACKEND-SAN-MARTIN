import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Incidente } from './incidente.entity';

@Entity('incidentes_historial')
export class MovimientoIncidente {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'incidente_id', type: 'varchar', length: 36 })
  incidenteId!: string;

  @ApiProperty({ enum: ['registrado', 'en_revision', 'sancionado', 'cerrado'] })
  @Column({ type: 'varchar', length: 30 })
  estado!: string;

  @ApiProperty()
  @Column({ type: 'datetime', precision: 6 })
  fecha!: Date;

  @ApiProperty()
  @Column({ type: 'text' })
  detalle!: string;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'varchar', length: 100, nullable: true })
  responsable!: string | null;

  @ManyToOne(() => Incidente, (incidente) => incidente.historial, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'incidente_id' })
  incidente?: Incidente;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;
}
