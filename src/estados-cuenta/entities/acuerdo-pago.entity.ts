import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Compromisos formales de pago pactados con un residente.
 * La tabla se crea de forma idempotente al iniciar el módulo porque el
 * proyecto usa TypeORM con `synchronize: false` y no cuenta con migraciones.
 */
@Entity('acuerdos_pago')
@Index(['residenteId', 'fechaAcuerdo'])
export class AcuerdoPago {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'residente_id', type: 'varchar', length: 36 })
  residenteId!: string;

  @Column({ name: 'fecha_acuerdo', type: 'date' })
  fechaAcuerdo!: string;

  @Column({ name: 'fecha_compromiso', type: 'date' })
  fechaCompromiso!: string;

  @Column({ name: 'monto_compromiso', type: 'int', unsigned: true })
  montoCompromiso!: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  observaciones!: string | null;

  @Column({ name: 'registrado_por', type: 'varchar', length: 150, nullable: true })
  registradoPor!: string | null;

  @Column({ type: 'boolean', default: false })
  cumplido!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt!: Date;
}
