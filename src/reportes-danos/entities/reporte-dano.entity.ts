import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
} from 'typeorm';
import { Habitacion } from '../../camas/entities/habitacion.entity';

@Entity('reportes_danos')
export class ReporteDano {
  @ApiProperty({ example: '7d7f2d8a-5f77-4a4d-9f4b-4fd8b5ca1122' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ type: () => Habitacion })
  @ManyToOne(() => Habitacion, { nullable: false })
  @JoinColumn({ name: 'habitacion_id', referencedColumnName: 'id' })
  habitacion!: Habitacion;

  @RelationId((reporte: ReporteDano) => reporte.habitacion)
  @ApiProperty({ example: 'habitacion-01', maxLength: 36 })
  habitacionId!: string;

  @ApiProperty({ example: 'Daño en la cerradura de la puerta' })
  @Column({ type: 'varchar', length: 255 })
  descripcion!: string;

  @ApiProperty()
  @CreateDateColumn({ name: 'fecha_reporte', type: 'datetime', precision: 6 })
  fechaReporte!: Date;
}
