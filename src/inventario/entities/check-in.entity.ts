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
import { ElementoInventario } from './elemento-inventario.entity';
import { EvidenciaCheckIn } from './evidencia-check-in.entity';

@Entity('check_ins')
@Index(['estudianteId'])
@Index(['habitacionId'])
@Index(['fechaIngreso'])
export class CheckIn {
  @ApiProperty({ example: '9e2d8a4b-6f4a-4e2c-9a1e-1d2b3c4d5e6f' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb' })
  @Column({ name: 'estudiante_id', type: 'varchar', length: 36 })
  estudianteId!: string;

  @ApiPropertyOptional({ example: 'Laura Gómez', nullable: true })
  @Column({ name: 'estudiante_nombre', type: 'varchar', length: 200, nullable: true })
  estudianteNombre?: string | null;

  @ApiPropertyOptional({ example: '1023456789', nullable: true })
  @Column({ name: 'estudiante_documento', type: 'varchar', length: 50, nullable: true })
  estudianteDocumento?: string | null;

  @ApiPropertyOptional({ example: 'Ingeniería de Sistemas', nullable: true })
  @Column({ name: 'estudiante_programa', type: 'varchar', length: 200, nullable: true })
  estudiantePrograma?: string | null;

  @ApiProperty({ example: 'hab-101' })
  @Column({ name: 'habitacion_id', type: 'varchar', length: 36 })
  habitacionId!: string;

  @ApiPropertyOptional({ description: 'Alias usado por CheckInPage', example: '101' })
  habitacion?: string;

  @ApiPropertyOptional({ example: 'cama-101-a', nullable: true })
  @Column({ name: 'cama_id', type: 'varchar', length: 36, nullable: true })
  camaId?: string | null;

  @ApiProperty({ example: '2026-11-29T10:00:00.000Z' })
  @Column({ name: 'fecha_ingreso', type: 'datetime', precision: 6 })
  fechaIngreso!: Date;

  @ApiPropertyOptional({ example: 'data:image/png;base64,...', nullable: true })
  @Column({ type: 'longtext', nullable: true })
  firma?: string | null;

  @ApiPropertyOptional({ example: 'ADMIN_SISTEMA', nullable: true })
  @Column({ name: 'creado_por', type: 'varchar', length: 100, nullable: true })
  creadoPor?: string | null;

  @ApiPropertyOptional({ example: 'Habitación entregada limpia y con llave principal', nullable: true })
  @Column({ type: 'varchar', length: 500, nullable: true })
  observaciones!: string | null;

  @ApiPropertyOptional({ description: 'Observaciones generales en el contrato de CheckInPage' })
  observacionesGenerales?: string | null;

  @ApiProperty({ type: () => ElementoInventario, isArray: true })
  @OneToMany(() => ElementoInventario, (elemento) => elemento.checkIn, {
    cascade: ['insert', 'update'],
  })
  elementos!: ElementoInventario[];

  @ApiProperty({ type: () => EvidenciaCheckIn, isArray: true })
  @OneToMany(() => EvidenciaCheckIn, (evidencia) => evidencia.checkIn)
  evidencias!: EvidenciaCheckIn[];

  @ApiPropertyOptional({ description: 'Inventario inicial en el contrato de CheckInPage' })
  items?: Array<{
    id: string;
    ambiente?: string | null;
    elemento: string;
    estado: string;
    observacion?: string | null;
  }>;

  @ApiPropertyOptional()
  fechaRegistro?: Date;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt!: Date;
}
