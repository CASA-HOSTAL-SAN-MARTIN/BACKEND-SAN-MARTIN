import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Rol } from '../auth/entities/rol.entity';
import { Usuario } from '../auth/entities/usuario.entity';
import { AuditoriaModule } from '../auditoria/auditoria.module';
import { AsignacionCama } from '../asignaciones/entities/asignacion-cama.entity';
import { Aspirante } from '../aspirantes/entities/aspirante.entity';
import { EntradaListaEspera } from '../lista-espera/entities/entrada-lista-espera.entity';
import { Solicitud } from './entities/solicitud.entity';
import { SolicitudesController } from './solicitudes.controller';
import { SolicitudesService } from './solicitudes.service';

@Module({
  imports: [
    AuthModule,
    AuditoriaModule,
    TypeOrmModule.forFeature([
      Solicitud,
      Usuario,
      Rol,
      Aspirante,
      EntradaListaEspera,
      AsignacionCama,
    ]),
  ],
  controllers: [SolicitudesController],
  providers: [SolicitudesService],
  exports: [SolicitudesService],
})
export class SolicitudesModule {}
