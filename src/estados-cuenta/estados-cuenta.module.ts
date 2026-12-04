import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AsignacionCama } from '../asignaciones/entities/asignacion-cama.entity';
import { Aspirante } from '../aspirantes/entities/aspirante.entity';
import { Beca } from '../becas/entities/beca.entity';
import { Cama } from '../camas/entities/cama.entity';
import { Habitacion } from '../camas/entities/habitacion.entity';
import { Contrato } from '../contratos/entities/contrato.entity';
import { Pago } from '../pagos/entities/pago.entity';
import { AcuerdoPago } from './entities/acuerdo-pago.entity';
import { EstadosCuentaController } from './estados-cuenta.controller';
import { EstadosCuentaService } from './estados-cuenta.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AcuerdoPago,
      Pago,
      Contrato,
      Beca,
      AsignacionCama,
      Aspirante,
      Cama,
      Habitacion,
    ]),
  ],
  controllers: [EstadosCuentaController],
  providers: [EstadosCuentaService],
  exports: [EstadosCuentaService],
})
export class EstadosCuentaModule {}
