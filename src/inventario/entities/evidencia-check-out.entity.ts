import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CheckOut } from './check-out.entity';

@Entity('check_out_evidencias')
@Index(['checkOutId'])
export class EvidenciaCheckOut {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'check_out_id', type: 'varchar', length: 36 })
  checkOutId!: string;

  @ApiProperty()
  @Column({ type: 'varchar', length: 500 })
  url!: string;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'nombre_archivo', type: 'varchar', length: 255, nullable: true })
  nombreArchivo!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'mime_type', type: 'varchar', length: 100, nullable: true })
  mimeType!: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ name: 'tamano_bytes', type: 'int', unsigned: true, nullable: true })
  tamanoBytes!: number | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'varchar', length: 500, nullable: true })
  descripcion!: string | null;

  @ManyToOne(() => CheckOut, (checkOut) => checkOut.evidencias, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'check_out_id' })
  checkOut?: CheckOut;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;
}
