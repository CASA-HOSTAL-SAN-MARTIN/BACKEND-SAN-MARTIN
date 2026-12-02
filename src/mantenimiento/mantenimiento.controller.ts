import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { UpdateEstadoMantenimientoDto } from './dto/update-estado-mantenimiento.dto';
import { ReporteMantenimiento } from './entities/reporte-mantenimiento.entity';
import { TicketMantenimiento } from './entities/ticket-mantenimiento.entity';
import { UpdateTicketMantenimientoDto } from './dto/update-ticket-mantenimiento.dto';
import { MantenimientoService } from './mantenimiento.service';

@ApiTags('Mantenimiento')
@ApiBearerAuth()
@Controller('api/mantenimiento')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN_SISTEMA, Role.COORDINACION_BIENESTAR, Role.ADMIN_FUNDACION, Role.MONITORA, Role.TECNICO_MANTENIMIENTO)
export class MantenimientoController {
  constructor(private readonly mantenimientoService: MantenimientoService) {}

  @Get()
  @ApiOperation({ summary: 'Consultar reportes de mantenimiento' })
  @ApiOkResponse({ type: ReporteMantenimiento, isArray: true })
  findAll(): Promise<ReporteMantenimiento[]> {
    return this.mantenimientoService.findAll();
  }

  @Get('tickets')
  @ApiOperation({ summary: 'Consultar tickets de mantenimiento' })
  @ApiOkResponse({ type: TicketMantenimiento, isArray: true })
  findTickets(): Promise<TicketMantenimiento[]> {
    return this.mantenimientoService.findTickets();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar un reporte de mantenimiento por identificador' })
  @ApiOkResponse({ type: ReporteMantenimiento })
  findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<ReporteMantenimiento> {
    return this.mantenimientoService.findOne(id);
  }

  @Patch(':id/estado')
  @ApiOperation({ summary: 'Actualizar el estado de un reporte de mantenimiento' })
  @ApiOkResponse({ type: ReporteMantenimiento })
  updateEstado(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateEstadoMantenimientoDto,
  ): Promise<ReporteMantenimiento> {
    return this.mantenimientoService.updateEstado(id, dto);
  }

  @Patch('tickets/:id')
  @ApiOperation({ summary: 'Actualizar el estado de un ticket de mantenimiento' })
  @ApiOkResponse({ type: TicketMantenimiento })
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateTicketMantenimientoDto,
  ): Promise<TicketMantenimiento> {
    return this.mantenimientoService.updateTicketStatus(id, dto);
  }
}
