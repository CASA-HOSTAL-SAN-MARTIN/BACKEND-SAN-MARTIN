import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { ConsultaEstadoPagosDto } from './dto/consulta-estado-pagos.dto';
import {
  EstadoCuentaResidenteDto,
  EstadoPagosResidenteDto,
  SaldosResidenteDto,
} from './dto/estado-cuenta-response.dto';
import { EstadoCuentaService } from './estado-cuenta.service';

@ApiTags('Residentes - Estado de Cuenta y Saldos')
@ApiBearerAuth()
@Controller('api/residentes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN_SISTEMA, Role.ADMIN_FUNDACION, Role.CONTABILIDAD)
export class EstadoCuentaController {
  constructor(private readonly estadoCuentaService: EstadoCuentaService) {}

  @Get(':id/estado-cuenta')
  @ApiOperation({
    summary: 'Consultar el estado de cuenta completo de un residente',
  })
  @ApiOkResponse({ type: EstadoCuentaResidenteDto })
  getEstadoCuenta(
    @Param('id') residenteId: string,
    @Query() query: ConsultaEstadoPagosDto,
  ): Promise<EstadoCuentaResidenteDto> {
    return this.estadoCuentaService.getEstadoCuenta(residenteId, query);
  }

  @Get(':id/saldos')
  @ApiOperation({
    summary: 'Consultar los saldos pendientes, mora y pagos acumulados de un residente',
  })
  @ApiOkResponse({ type: SaldosResidenteDto })
  getSaldos(
    @Param('id') residenteId: string,
    @Query() query: ConsultaEstadoPagosDto,
  ): Promise<SaldosResidenteDto> {
    return this.estadoCuentaService.getSaldos(residenteId, query);
  }

  @Get(':id/estado-pagos')
  @ApiOperation({
    summary: 'Consultar el estado de los pagos por periodo y posibles situaciones de mora',
  })
  @ApiOkResponse({ type: EstadoPagosResidenteDto })
  getEstadoPagos(
    @Param('id') residenteId: string,
    @Query() query: ConsultaEstadoPagosDto,
  ): Promise<EstadoPagosResidenteDto> {
    return this.estadoCuentaService.getEstadoPagos(residenteId, query);
  }
}
