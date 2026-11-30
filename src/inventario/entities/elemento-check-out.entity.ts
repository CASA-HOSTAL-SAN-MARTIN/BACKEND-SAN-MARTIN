import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CheckOut } from './check-out.entity';

@Entity('check_out_elementos')
@Index(['checkOutId'])
export class ElementoCheckOut {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'check_out_id', type: 'varchar', length: 36 })
  checkOutId!: string;

  @ApiProperty({ example: 'Cama sencilla' })
  @Column({ type: 'varchar', length: 120 })
  nombre!: string;

  @ApiProperty({ example: 'bueno' })
  @Column({ type: 'varchar', length: 60 })
  estado!: string;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int', unsigned: true, default: 1 })
  cantidad!: number;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'varchar', length: 500, nullable: true })
  observaciones!: string | null;

  @ManyToOne(() => CheckOut, (checkOut) => checkOut.elementos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'check_out_id' })
  checkOut?: CheckOut;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;
}
