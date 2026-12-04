import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CreateSolicitudDto } from './dto/create-solicitud.dto';
import { Solicitud } from './entities/solicitud.entity';
import { SolicitudesService } from './solicitudes.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { UpdateSolicitudEstadoDto } from './dto/update-solicitud-estado.dto';
import { ConsultaEstadoSolicitudDto } from './dto/consulta-estado-solicitud.dto';
import { RetireApplicantDto } from './dto/retire-applicant.dto';
import { Request } from 'express';

interface AuthenticatedRequest extends Request {
  user: { id: string };
}

@ApiTags('Solicitudes')
@Controller('api/solicitudes')
export class SolicitudesController {
  constructor(private readonly solicitudesService: SolicitudesService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar una solicitud de cupo' })
  @ApiCreatedResponse({ type: Solicitud })
  create(@Body() createSolicitudDto: CreateSolicitudDto): Promise<Solicitud & { confirmationEmailSent: boolean }> {
    return this.solicitudesService.create(createSolicitudDto);
  }

  @Post('consultar-estado')
  @ApiOperation({ summary: 'Consultar el estado usando el radicado y el correo registrado' })
  @ApiOkResponse({ description: 'Devuelve únicamente el radicado, el estado y la fecha de recepción.' })
  checkPublicStatus(@Body() dto: ConsultaEstadoSolicitudDto) {
    return this.solicitudesService.checkPublicStatus(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_SISTEMA, Role.COORDINACION_BIENESTAR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar las solicitudes registradas' })
  @ApiOkResponse({ type: Solicitud, isArray: true })
  findAll(): Promise<Solicitud[]> {
    return this.solicitudesService.findAll();
  }

  @Get('mia')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ASPIRANTE_RESIDENTE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar el estado de la solicitud propia del aspirante autenticado' })
  @ApiOkResponse({ type: Solicitud })
  findMine(@Req() request: AuthenticatedRequest): Promise<Solicitud> {
    return this.solicitudesService.findMine(request.user.id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_SISTEMA, Role.COORDINACION_BIENESTAR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar una solicitud por identificador' })
  @ApiOkResponse({ type: Solicitud })
  findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<Solicitud> {
    return this.solicitudesService.findOne(id);
  }

  @Patch(':id/estado')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_SISTEMA, Role.COORDINACION_BIENESTAR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar el estado de revisión de una solicitud' })
  @ApiOkResponse({ type: Solicitud })
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateSolicitudEstadoDto,
  ): Promise<Solicitud> {
    return this.solicitudesService.updateStatus(id, dto);
  }

  @Post(':id/baja')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_SISTEMA, Role.COORDINACION_BIENESTAR)
  @ApiOperation({ summary: 'Dar de baja una solicitud y desactivar su acceso' })
  @ApiOkResponse({ type: Solicitud })
  retire(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RetireApplicantDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<Solicitud> {
    return this.solicitudesService.retireSolicitud(id, dto, request.user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_SISTEMA)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar permanentemente una solicitud aprobada o archivada' })
  deletePermanently(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    return this.solicitudesService.permanentlyDeleteSolicitud(id, request.user.id);
  }
}
