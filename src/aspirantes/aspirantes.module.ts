import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AspirantesController } from './aspirantes.controller';
import { AspirantesService } from './aspirantes.service';
import { ApplicantOnboardingController } from './applicant-onboarding.controller';
import { ApplicantOnboardingService } from './applicant-onboarding.service';
import { Aspirante } from './entities/aspirante.entity';
import { Usuario } from '../auth/entities/usuario.entity';
import { Solicitud } from '../solicitudes/entities/solicitud.entity';
import { EntradaListaEspera } from '../lista-espera/entities/entrada-lista-espera.entity';
import { AsignacionCama } from '../asignaciones/entities/asignacion-cama.entity';
import { Cama } from '../camas/entities/cama.entity';
import { Habitacion } from '../camas/entities/habitacion.entity';
import { SolicitudesModule } from '../solicitudes/solicitudes.module';

@Module({
  imports: [
    SolicitudesModule,
    TypeOrmModule.forFeature([
      Aspirante,
      Usuario,
      Solicitud,
      EntradaListaEspera,
      AsignacionCama,
      Cama,
      Habitacion,
    ]),
  ],
  controllers: [AspirantesController, ApplicantOnboardingController],
  providers: [AspirantesService, ApplicantOnboardingService],
  exports: [AspirantesService, ApplicantOnboardingService],
})
export class AspirantesModule {}
