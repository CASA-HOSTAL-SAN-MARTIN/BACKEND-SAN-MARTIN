import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Habitacion } from '../camas/entities/habitacion.entity';
import { ReporteDano } from './entities/reporte-dano.entity';
import { ReportesDanosController } from './reportes-danos.controller';
import { ReportesDanosService } from './reportes-danos.service';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([ReporteDano, Habitacion])],
  controllers: [ReportesDanosController],
  providers: [ReportesDanosService],
  exports: [ReportesDanosService],
})
export class ReportesDanosModule {}
