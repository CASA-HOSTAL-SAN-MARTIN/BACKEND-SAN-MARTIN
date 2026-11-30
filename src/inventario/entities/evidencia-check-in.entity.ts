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

@Entity('check_in_evidencias')
@Index(['checkInId'])
@Index(['elementoId'])
export class EvidenciaCheckIn {
  @ApiProperty({ example: 'f1e2d3c4-b5a6-4789-9012-3456789abcde' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: '9e2d8a4b-6f4a-4e2c-9a1e-1d2b3c4d5e6f' })
  @Column({ name: 'check_in_id', type: 'varchar', length: 36 })
  checkInId!: string;

  @ApiPropertyOptional({ example: 'c4a1d2e3-4b5c-6d7e-8f9a-0b1c2d3e4f5a', nullable: true })
  @Column({ name: 'elemento_id', type: 'varchar', length: 36, nullable: true })
  elementoId!: string | null;

  @ApiProperty({ example: 'https://storage.example.com/bucket/check-in/foto-1.jpg' })
  @Column({ type: 'varchar', length: 500 })
  url!: string;

  @ApiPropertyOptional({ example: 'foto-1.jpg', nullable: true })
  @Column({ name: 'nombre_archivo', type: 'varchar', length: 255, nullable: true })
  nombreArchivo!: string | null;

  @ApiPropertyOptional({ example: 'image/jpeg', nullable: true })
  @Column({ name: 'mime_type', type: 'varchar', length: 100, nullable: true })
  mimeType!: string | null;

  @ApiPropertyOptional({ example: 245760, nullable: true })
  @Column({ name: 'tamano_bytes', type: 'int', unsigned: true, nullable: true })
  tamanoBytes!: number | null;

  @ApiPropertyOptional({ example: 'Estado inicial del escritorio al ingreso', nullable: true })
  @Column({ type: 'varchar', length: 500, nullable: true })
  descripcion!: string | null;

  @ManyToOne(() => CheckIn, (checkIn) => checkIn.evidencias, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'check_in_id' })
  checkIn?: CheckIn;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;
}
