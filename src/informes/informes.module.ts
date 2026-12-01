import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AsignacionCama } from '../asignaciones/entities/asignacion-cama.entity';
import { Beca } from '../becas/entities/beca.entity';
import { Cama } from '../camas/entities/cama.entity';
import { Habitacion } from '../camas/entities/habitacion.entity';
import { Contrato } from '../contratos/entities/contrato.entity';
import { ReporteMantenimiento } from '../mantenimiento/entities/reporte-mantenimiento.entity';
import { Pago } from '../pagos/entities/pago.entity';
import { ReporteDano } from '../reportes-danos/entities/reporte-dano.entity';
import { InformesController } from './informes.controller';
import { InformesService } from './informes.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Habitacion,
      Cama,
      AsignacionCama,
      Pago,
      Contrato,
      Beca,
      ReporteDano,
      ReporteMantenimiento,
    ]),
  ],
  controllers: [InformesController],
  providers: [InformesService],
  exports: [InformesService],
})
export class InformesModule {}
