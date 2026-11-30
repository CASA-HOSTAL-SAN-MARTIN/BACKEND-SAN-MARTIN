import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CheckInController } from './check-in.controller';
import { CheckInService } from './check-in.service';
import { CheckOutController } from './check-out.controller';
import { CheckOutService } from './check-out.service';
import { CheckIn } from './entities/check-in.entity';
import { CheckOut } from './entities/check-out.entity';
import { ElementoCheckOut } from './entities/elemento-check-out.entity';
import { ElementoInventario } from './entities/elemento-inventario.entity';
import { EvidenciaCheckIn } from './entities/evidencia-check-in.entity';
import { EvidenciaCheckOut } from './entities/evidencia-check-out.entity';
import { EvidenciaStorageService } from './evidencia-storage.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CheckIn,
      ElementoInventario,
      EvidenciaCheckIn,
      CheckOut,
      ElementoCheckOut,
      EvidenciaCheckOut,
    ]),
  ],
  controllers: [CheckInController, CheckOutController],
  providers: [CheckInService, CheckOutService, EvidenciaStorageService],
  exports: [CheckInService, CheckOutService],
})
export class InventarioModule {}
