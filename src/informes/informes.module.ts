import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AsignacionCama } from '../asignaciones/entities/asignacion-cama.entity';
import { Cama } from '../camas/entities/cama.entity';
import { Incidente } from '../incidentes/entities/incidente.entity';
import { TicketMantenimiento } from '../mantenimiento/entities/ticket-mantenimiento.entity';
import { Pago } from '../pagos/entities/pago.entity';
import { InformesController } from './informes.controller';
import { InformesService } from './informes.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Cama, AsignacionCama, Pago, Incidente, TicketMantenimiento]),
  ],
  controllers: [InformesController],
  providers: [InformesService],
})
export class InformesModule {}
