import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Beca } from '../becas/entities/beca.entity';
import { Contrato } from '../contratos/entities/contrato.entity';
import { DepositosController } from './depositos.controller';
import { Pago } from './entities/pago.entity';
import { EstadoCuentaController } from './estado-cuenta.controller';
import { EstadoCuentaService } from './estado-cuenta.service';
import { PagosController } from './pagos.controller';
import { PagosService } from './pagos.service';
import { ResidentesPagosController } from './residentes-pagos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Pago, Contrato, Beca])],
  controllers: [
    PagosController,
    DepositosController,
    ResidentesPagosController,
    EstadoCuentaController,
  ],
  providers: [PagosService, EstadoCuentaService],
  exports: [PagosService, EstadoCuentaService],
})
export class PagosModule {}
