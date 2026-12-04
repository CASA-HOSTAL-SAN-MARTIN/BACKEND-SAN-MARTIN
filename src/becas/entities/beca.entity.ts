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
import { MovimientoBeca } from './movimiento-beca.entity';

@Entity('becas')
@Index(['numeroDocumento'])
export class Beca {
  @ApiProperty({ example: '7d7f2d8a-5f77-4a4d-9f4b-4fd8b5ca1122' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /**
   * Alias legacy del contrato anterior. No se persiste: la columna real es
   * `estudiante_id`, por lo que este campo solo existe para compatibilidad.
   */
  @ApiPropertyOptional({ example: 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb', nullable: true })
  residenteId?: string | null;

  @ApiProperty({ example: 'Beca de alojamiento' })
  @Column({ name: 'tipo_beca', type: 'varchar', length: 100 })
  tipoBeca!: string;

  @ApiProperty({ type: Number, example: 350000.5 })
  @Column({
    name: 'monto_mensual',
    type: 'decimal',
    precision: 14,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string | number) => Number(value),
    },
  })
  montoMensual!: number;

  /**
   * Alias legacy del contrato anterior. No se persiste: la columna real es
   * `entidad_otorgante`.
   */
  @ApiPropertyOptional({ example: 'Universidad del Otún', nullable: true })
  entidadFinanciadora?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'estudiante_nombre', type: 'varchar', length: 180, nullable: true })
  estudianteNombre!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'numero_documento', type: 'varchar', length: 30, nullable: true })
  numeroDocumento!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'estudiante_id', type: 'varchar', length: 36, nullable: true })
  estudianteId!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'programa_academico', type: 'varchar', length: 180, nullable: true })
  programaAcademico!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'varchar', length: 180, nullable: true })
  universidad!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'entidad_otorgante', type: 'varchar', length: 180, nullable: true })
  entidadOtorgante!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'porcentaje_cobertura', type: 'decimal', precision: 5, scale: 2, nullable: true })
  porcentajeCobertura!: number | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'fecha_inicio', type: 'date', nullable: true })
  fechaInicio!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'fecha_fin', type: 'date', nullable: true })
  fechaFin!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'text', nullable: true })
  observaciones!: string | null;

  @ApiProperty({ enum: ['pendiente', 'girada', 'conciliada'] })
  @Column({ type: 'varchar', length: 30, default: 'pendiente' })
  estado!: string;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'registrado_por', type: 'varchar', length: 150, nullable: true })
  registradoPor!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'fecha_giro', type: 'date', nullable: true })
  fechaGiro!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'valor_girado', type: 'decimal', precision: 14, scale: 2, nullable: true })
  valorGirado!: number | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'referencia_giro', type: 'varchar', length: 120, nullable: true })
  referenciaGiro!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'banco_entidad_giro', type: 'varchar', length: 180, nullable: true })
  bancoEntidadGiro!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'observaciones_giro', type: 'text', nullable: true })
  observacionesGiro!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'fecha_conciliacion', type: 'date', nullable: true })
  fechaConciliacion!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'referencia_extracto', type: 'varchar', length: 120, nullable: true })
  referenciaExtracto!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'valor_conciliado', type: 'decimal', precision: 14, scale: 2, nullable: true })
  valorConciliado!: number | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'observaciones_conciliacion', type: 'text', nullable: true })
  observacionesConciliacion!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'conciliado_por', type: 'varchar', length: 150, nullable: true })
  conciliadoPor!: string | null;

  @ApiProperty({ type: () => MovimientoBeca, isArray: true })
  @OneToMany(() => MovimientoBeca, (movimiento) => movimiento.beca, {
    cascade: ['insert'],
  })
  historial!: MovimientoBeca[];

  @Column({
    name: 'fecha_registro',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  fechaRegistro!: Date;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt!: Date;
}
