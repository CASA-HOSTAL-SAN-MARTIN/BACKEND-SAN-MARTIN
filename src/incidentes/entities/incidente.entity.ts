import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ImplicadoIncidente } from './implicado-incidente.entity';
import { MovimientoIncidente } from './movimiento-incidente.entity';

@Entity('incidentes')
export class Incidente {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ enum: ['convivencia', 'dano_bienes', 'ruido', 'visitas', 'agresion', 'otro'] })
  @Column({ type: 'varchar', length: 40 })
  categoria!: string;

  @ApiProperty({ enum: ['leve', 'grave', 'muy_grave'] })
  @Column({ type: 'varchar', length: 30 })
  gravedad!: string;

  @ApiProperty()
  @Column({ type: 'date' })
  fecha!: string;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'time', nullable: true })
  hora!: string | null;

  @ApiProperty()
  @Column({ type: 'varchar', length: 180 })
  lugar!: string;

  @ApiProperty()
  @Column({ type: 'text' })
  descripcion!: string;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'text', nullable: true })
  sancion!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'evidencia_nombre', type: 'varchar', length: 255, nullable: true })
  evidenciaNombre!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'evidencia_url', type: 'varchar', length: 500, nullable: true })
  evidenciaUrl!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'reportado_por', type: 'varchar', length: 100, nullable: true })
  reportadoPor!: string | null;

  @ApiProperty({ enum: ['registrado', 'en_revision', 'sancionado', 'cerrado'] })
  @Column({ type: 'varchar', length: 30, default: 'registrado' })
  estado!: string;

  @ApiProperty({ type: () => ImplicadoIncidente, isArray: true })
  @OneToMany(() => ImplicadoIncidente, (implicado) => implicado.incidente, {
    cascade: ['insert'],
  })
  implicados!: ImplicadoIncidente[];

  @ApiProperty({ type: () => MovimientoIncidente, isArray: true })
  @OneToMany(() => MovimientoIncidente, (movimiento) => movimiento.incidente, {
    cascade: ['insert'],
  })
  historial!: MovimientoIncidente[];

  @Column({
    name: 'fecha_registro',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  fechaRegistro!: Date;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt!: Date;
}
