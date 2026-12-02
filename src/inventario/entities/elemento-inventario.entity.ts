import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CheckIn } from './check-in.entity';

@Entity('inventario_elementos')
@Index(['checkInId'])
export class ElementoInventario {
  @ApiProperty({ example: 'c4a1d2e3-4b5c-6d7e-8f9a-0b1c2d3e4f5a' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: '9e2d8a4b-6f4a-4e2c-9a1e-1d2b3c4d5e6f' })
  @Column({ name: 'check_in_id', type: 'varchar', length: 36 })
  checkInId!: string;

  @ApiPropertyOptional({ example: 'Habitación', nullable: true })
  @Column({ type: 'varchar', length: 120, nullable: true })
  ambiente?: string | null;

  @ApiProperty({ example: 'Cama sencilla' })
  @Column({ type: 'varchar', length: 120 })
  nombre!: string;

  @ApiProperty({ example: 'bueno' })
  @Column({ type: 'varchar', length: 60 })
  estado!: string;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int', unsigned: true, default: 1 })
  cantidad!: number;

  @ApiPropertyOptional({ example: 'Sin rayones ni golpes visibles', nullable: true })
  @Column({ type: 'varchar', length: 500, nullable: true })
  observaciones!: string | null;

  @ManyToOne(() => CheckIn, (checkIn) => checkIn.elementos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'check_in_id' })
  checkIn?: CheckIn;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;
}
