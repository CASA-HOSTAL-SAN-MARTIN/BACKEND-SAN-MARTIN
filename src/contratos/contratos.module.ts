import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ContratosController } from "./contratos.controller";
import { ContratosService } from "./contratos.service";
import { Contrato } from "./entities/contrato.entity";
import { AuditoriaModule } from "../auditoria/auditoria.module";

@Module({
  imports: [TypeOrmModule.forFeature([Contrato]), AuditoriaModule],
  controllers: [ContratosController],
  providers: [ContratosService],
  exports: [ContratosService],
})
export class ContratosModule {}
