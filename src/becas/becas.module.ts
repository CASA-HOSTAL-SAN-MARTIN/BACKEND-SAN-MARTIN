import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Beca } from './entities/beca.entity';
import { MovimientoBeca } from './entities/movimiento-beca.entity';
import { BecasController } from './becas.controller';
import { BecasService } from './becas.service';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Beca, MovimientoBeca])],
  controllers: [BecasController],
  providers: [BecasService],
  exports: [BecasService],
})
export class BecasModule {}
