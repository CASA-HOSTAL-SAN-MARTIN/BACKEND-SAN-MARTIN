import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IncidentesController, ResidentIncidentesController } from './incidentes.controller';
import { IncidenteEvidenceStorageService } from './incidente-evidence-storage.service';
import { IncidentesService } from './incidentes.service';
import { Incidente } from './entities/incidente.entity';
import { ImplicadoIncidente } from './entities/implicado-incidente.entity';
import { MovimientoIncidente } from './entities/movimiento-incidente.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Incidente, ImplicadoIncidente, MovimientoIncidente])],
  controllers: [IncidentesController, ResidentIncidentesController],
  providers: [IncidentesService, IncidenteEvidenceStorageService],
  exports: [IncidentesService],
})
export class IncidentesModule {}
