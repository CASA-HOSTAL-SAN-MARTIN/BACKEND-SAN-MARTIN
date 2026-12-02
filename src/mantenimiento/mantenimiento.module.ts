import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HistorialEstadoMantenimiento } from './entities/historial-estado-mantenimiento.entity';
import { ReporteMantenimiento } from './entities/reporte-mantenimiento.entity';
import { TicketMantenimiento } from './entities/ticket-mantenimiento.entity';
import { MantenimientoController } from './mantenimiento.controller';
import { MantenimientoService } from './mantenimiento.service';
import { ReporteDanoEvidenceStorageService } from './reporte-dano-evidence-storage.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ReporteMantenimiento,
      HistorialEstadoMantenimiento,
      TicketMantenimiento,
    ]),
  ],
  controllers: [MantenimientoController],
  providers: [MantenimientoService, ReporteDanoEvidenceStorageService],
  exports: [MantenimientoService],
})
export class MantenimientoModule {}
