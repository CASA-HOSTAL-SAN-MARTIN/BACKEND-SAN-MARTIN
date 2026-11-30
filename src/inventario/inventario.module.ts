import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CheckInController } from './check-in.controller';
import { CheckInService } from './check-in.service';
import { CheckIn } from './entities/check-in.entity';
import { ElementoInventario } from './entities/elemento-inventario.entity';
import { EvidenciaCheckIn } from './entities/evidencia-check-in.entity';
import { EvidenciaStorageService } from './evidencia-storage.service';

@Module({
  imports: [TypeOrmModule.forFeature([CheckIn, ElementoInventario, EvidenciaCheckIn])],
  controllers: [CheckInController],
  providers: [CheckInService, EvidenciaStorageService],
  exports: [CheckInService],
})
export class InventarioModule {}
