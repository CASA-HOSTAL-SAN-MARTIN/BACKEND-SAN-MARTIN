import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { CreateAcuerdoPagoDto } from './dto/create-acuerdo-pago.dto';
import { QueryEstadosCuentaDto } from './dto/query-estados-cuenta.dto';
import { EstadosCuentaService } from './estados-cuenta.service';

interface AuthenticatedRequest extends Request {
  user: { id: string; correo?: string; nombre?: string };
}

const ROLES_CARTERA = [
  Role.ADMIN_SISTEMA,
  Role.ADMIN_FUNDACION,
  Role.CONTABILIDAD,
  Role.COORDINACION_BIENESTAR,
] as const;

@ApiTags('Estados de cuenta y cartera')
@ApiBearerAuth()
@Controller('api/estados-cuenta')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ROLES_CARTERA)
export class EstadosCuentaController {
  constructor(private readonly estadosCuentaService: EstadosCuentaService) {}

  @Get()
  @ApiOperation({ summary: 'Listar estados de cuenta de los residentes' })
  @ApiOkResponse({ description: 'Listado de estados de cuenta' })
  @ApiQuery({ name: 'estadoMora', required: false })
  @ApiQuery({ name: 'search', required: false })
  findAll(@Query() query: QueryEstadosCuentaDto) {
    return this.estadosCuentaService.findAll(query);
  }

  @Get('resumen-cartera')
  @ApiOperation({ summary: 'Obtener el resumen consolidado de cartera y mora' })
  @ApiOkResponse({ description: 'Resumen de cartera' })
  getResumen() {
    return this.estadosCuentaService.getResumen();
  }

  @Get('documento/:numeroDocumento')
  @ApiOperation({ summary: 'Consultar el estado de cuenta por número de documento' })
  @ApiParam({ name: 'numeroDocumento' })
  findByDocumento(@Param('numeroDocumento') numeroDocumento: string) {
    return this.estadosCuentaService.findByDocumento(numeroDocumento);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar el estado de cuenta de un residente' })
  @ApiParam({ name: 'id' })
  findOne(@Param('id') id: string) {
    return this.estadosCuentaService.findOne(id);
  }

  @Post(':residenteId/acuerdos-pago')
  @ApiOperation({ summary: 'Registrar un acuerdo o compromiso de pago' })
  @ApiCreatedResponse({ description: 'Acuerdo de pago registrado' })
  createAcuerdo(
    @Param('residenteId') residenteId: string,
    @Body() dto: CreateAcuerdoPagoDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const registradoPor = dto.registradoPor || request.user?.correo || request.user?.id;
    return this.estadosCuentaService.createAcuerdo(residenteId, dto, registradoPor);
  }
}
