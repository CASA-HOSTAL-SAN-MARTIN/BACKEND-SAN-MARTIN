import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Habitacion } from '../camas/entities/habitacion.entity';
import { MantenimientoModule } from '../mantenimiento/mantenimiento.module';
import { ReportesDanosController as TicketsReportesDanosController } from '../mantenimiento/reportes-danos.controller';
import { ReporteDano } from './entities/reporte-dano.entity';
import { ReportesDanosController } from './reportes-danos.controller';
import { ReportesDanosService } from './reportes-danos.service';

@Module({
  imports: [
    AuthModule,
    MantenimientoModule,
    TypeOrmModule.forFeature([ReporteDano, Habitacion]),
  ],
  controllers: [TicketsReportesDanosController, ReportesDanosController],
  providers: [ReportesDanosService],
  exports: [ReportesDanosService],
})
export class ReportesDanosModule {}
