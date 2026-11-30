import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HistorialEstadoMantenimiento } from './entities/historial-estado-mantenimiento.entity';
import { ReporteMantenimiento } from './entities/reporte-mantenimiento.entity';
import { MantenimientoController } from './mantenimiento.controller';
import { MantenimientoService } from './mantenimiento.service';

@Module({
  imports: [TypeOrmModule.forFeature([ReporteMantenimiento, HistorialEstadoMantenimiento])],
  controllers: [MantenimientoController],
  providers: [MantenimientoService],
  exports: [MantenimientoService],
})
export class MantenimientoModule {}
