import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('aspirantes')
export class Aspirante {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'nombre_completo', type: 'text' })
  nombreCompleto!: string;

  @Column({ name: 'num_doc', type: 'text' })
  numDoc!: string;

  @Column({ type: 'text' })
  programa!: string;

  @Column({ type: 'double', nullable: true })
  promedio!: number | null;

  @Column({ type: 'int' })
  edad!: number;

  @Index('uq_aspirantes_usuario_id', { unique: true })
  @Column({ name: 'usuario_id', type: 'varchar', length: 36, nullable: true })
  usuarioId!: string | null;

  @Column({ type: 'boolean', default: true })
  activo!: boolean;

  @Column({ name: 'motivo_baja', type: 'varchar', length: 500, nullable: true })
  motivoBaja!: string | null;

  @Column({ name: 'fecha_baja', type: 'datetime', precision: 6, nullable: true })
  fechaBaja!: Date | null;
}
