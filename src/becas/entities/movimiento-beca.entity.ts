import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Beca } from './beca.entity';

@Entity('becas_historial')
export class MovimientoBeca {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'beca_id', type: 'varchar', length: 36 })
  becaId!: string;

  @ApiProperty({ enum: ['registro', 'giro', 'conciliacion'] })
  @Column({ type: 'varchar', length: 30 })
  tipo!: string;

  @ApiProperty()
  @Column({ type: 'datetime', precision: 6 })
  fecha!: Date;

  @ApiProperty()
  @Column({ type: 'text' })
  detalle!: string;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'varchar', length: 150, nullable: true })
  responsable!: string | null;

  @ManyToOne(() => Beca, (beca) => beca.historial, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'beca_id' })
  beca?: Beca;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;
}
