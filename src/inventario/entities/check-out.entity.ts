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
import { ElementoCheckOut } from './elemento-check-out.entity';
import { EvidenciaCheckOut } from './evidencia-check-out.entity';

@Entity('check_outs')
@Index(['checkInId'])
@Index(['fechaSalida'])
export class CheckOut {
  @ApiProperty({ example: '8b1c2d3e-4f5a-6789-0abc-def123456789' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: '9e2d8a4b-6f4a-4e2c-9a1e-1d2b3c4d5e6f' })
  @Column({ name: 'check_in_id', type: 'varchar', length: 36 })
  checkInId!: string;

  @ApiProperty({ example: '2026-12-01T15:00:00.000Z' })
  @Column({ name: 'fecha_salida', type: 'datetime', precision: 6 })
  fechaSalida!: Date;

  @ApiPropertyOptional({ example: 'Salida sin novedades graves', nullable: true })
  @Column({ type: 'varchar', length: 500, nullable: true })
  observaciones!: string | null;

  @ApiPropertyOptional({ example: 'Ana Firma', nullable: true })
  @Column({ name: 'firma_salida', type: 'varchar', length: 120, nullable: true })
  firmaSalida!: string | null;

  @ApiProperty({ type: () => ElementoCheckOut, isArray: true })
  @OneToMany(() => ElementoCheckOut, (elemento) => elemento.checkOut, { cascade: ['insert', 'update'] })
  elementos!: ElementoCheckOut[];

  @ApiProperty({ type: () => EvidenciaCheckOut, isArray: true })
  @OneToMany(() => EvidenciaCheckOut, (evidencia) => evidencia.checkOut)
  evidencias!: EvidenciaCheckOut[];

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt!: Date;
}
