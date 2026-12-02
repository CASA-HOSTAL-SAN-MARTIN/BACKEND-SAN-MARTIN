import { ApiProperty } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Incidente } from './incidente.entity';

@Entity('incidentes_implicados')
export class ImplicadoIncidente {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'incidente_id', type: 'varchar', length: 36 })
  incidenteId!: string;

  @ApiProperty()
  @Column({ type: 'varchar', length: 180 })
  nombre!: string;

  @ApiProperty()
  @Column({ name: 'numero_documento', type: 'varchar', length: 30 })
  numeroDocumento!: string;

  @ApiProperty({ enum: ['residente', 'visitante', 'personal'] })
  @Column({ type: 'varchar', length: 30 })
  rol!: string;

  @ManyToOne(() => Incidente, (incidente) => incidente.implicados, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'incidente_id' })
  incidente?: Incidente;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;
}
