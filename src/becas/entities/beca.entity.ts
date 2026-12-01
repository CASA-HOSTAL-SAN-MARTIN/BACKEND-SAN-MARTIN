import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('becas')
@Index(['residenteId'])
export class Beca {
  @ApiProperty({ example: '7d7f2d8a-5f77-4a4d-9f4b-4fd8b5ca1122' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: 'b6f2e7fb-1d9a-4d7d-9bc5-1a15e72f21cb' })
  @Column({ name: 'residente_id', type: 'varchar', length: 36 })
  residenteId!: string;

  @ApiProperty({ example: 'Beca de alojamiento' })
  @Column({ name: 'tipo_beca', type: 'varchar', length: 100 })
  tipoBeca!: string;

  @ApiProperty({ type: Number, example: 350000.5 })
  @Column({
    name: 'monto_mensual',
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string | number) => Number(value),
    },
  })
  montoMensual!: number;

  @ApiProperty({ example: 'Universidad del Otún' })
  @Column({ name: 'entidad_financiadora', type: 'varchar', length: 150 })
  entidadFinanciadora!: string;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt!: Date;
}
