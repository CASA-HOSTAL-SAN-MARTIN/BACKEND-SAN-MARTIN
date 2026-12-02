import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AsignacionesController } from "./asignaciones.controller";
import { AsignacionesService } from "./asignaciones.service";
import { AsignacionCama } from "./entities/asignacion-cama.entity";
import { Cama } from "../camas/entities/cama.entity";
import { EntradaListaEspera } from "../lista-espera/entities/entrada-lista-espera.entity";
import { AuditoriaModule } from "../auditoria/auditoria.module";
import { Aspirante } from "../aspirantes/entities/aspirante.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([AsignacionCama, Cama, EntradaListaEspera, Aspirante]),
    AuditoriaModule,
  ],
  controllers: [AsignacionesController],
  providers: [AsignacionesService],
  exports: [AsignacionesService],
})
export class AsignacionesModule {}
