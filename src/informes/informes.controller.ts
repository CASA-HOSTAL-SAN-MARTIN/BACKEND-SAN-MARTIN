import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { InformesService } from './informes.service';

@ApiTags('Informes')
@ApiBearerAuth()
@Controller('api/informes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(
  Role.ADMIN_SISTEMA,
  Role.COORDINACION_BIENESTAR,
  Role.ADMIN_FUNDACION,
  Role.MONITORA,
  Role.TECNICO_MANTENIMIENTO,
  Role.CONTABILIDAD,
)
export class InformesController {
  constructor(private readonly informesService: InformesService) {}

  @Get('ocupacion')
  @ApiOperation({ summary: 'Consultar resumen y registros reales de ocupación de camas' })
  @ApiOkResponse()
  ocupacion() {
    return this.informesService.ocupacion();
  }

  @Get('pagos')
  @ApiOperation({ summary: 'Consultar resumen y registros reales de pagos' })
  @ApiOkResponse()
  pagos() {
    return this.informesService.pagos();
  }

  @Get('convivencia')
  @ApiOperation({ summary: 'Consultar resumen y registros reales de incidentes' })
  @ApiOkResponse()
  convivencia() {
    return this.informesService.convivencia();
  }

  @Get('mantenimiento')
  @ApiOperation({ summary: 'Consultar resumen y registros reales de mantenimiento' })
  @ApiOkResponse()
  mantenimiento() {
    return this.informesService.mantenimiento();
  }
}
