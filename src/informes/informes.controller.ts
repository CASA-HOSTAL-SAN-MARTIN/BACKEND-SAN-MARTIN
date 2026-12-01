import { Controller, Get, Query, UseGuards } from '@nestjs/common';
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
import {
  InformeConvivenciaQueryDto,
  InformeMantenimientoQueryDto,
  InformeOcupacionQueryDto,
  InformePagosQueryDto,
} from './dto/informe-query.dto';
import {
  InformeConvivenciaDto,
  InformeMantenimientoDto,
  InformeOcupacionDto,
  InformePagosDto,
} from './dto/informes-response.dto';
import { InformesService } from './informes.service';

@ApiTags('Informes Consolidados')
@ApiBearerAuth()
@Controller('api/informes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN_SISTEMA, Role.COORDINACION_BIENESTAR, Role.ADMIN_FUNDACION)
export class InformesController {
  constructor(private readonly informesService: InformesService) {}

  @Get('ocupacion')
  @Roles(
    Role.ADMIN_SISTEMA,
    Role.COORDINACION_BIENESTAR,
    Role.ADMIN_FUNDACION,
    Role.MONITORA,
  )
  @ApiOperation({ summary: 'Generar informe consolidado de ocupación' })
  @ApiOkResponse({ type: InformeOcupacionDto })
  getInformeOcupacion(
    @Query() query: InformeOcupacionQueryDto,
  ): Promise<InformeOcupacionDto> {
    return this.informesService.getInformeOcupacion(query);
  }

  @Get('pagos')
  @Roles(
    Role.ADMIN_SISTEMA,
    Role.COORDINACION_BIENESTAR,
    Role.ADMIN_FUNDACION,
    Role.CONTABILIDAD,
  )
  @ApiOperation({ summary: 'Generar informe consolidado de pagos' })
  @ApiOkResponse({ type: InformePagosDto })
  getInformePagos(
    @Query() query: InformePagosQueryDto,
  ): Promise<InformePagosDto> {
    return this.informesService.getInformePagos(query);
  }

  @Get('convivencia')
  @Roles(
    Role.ADMIN_SISTEMA,
    Role.COORDINACION_BIENESTAR,
    Role.ADMIN_FUNDACION,
    Role.MONITORA,
  )
  @ApiOperation({ summary: 'Generar informe consolidado de convivencia e incidentes' })
  @ApiOkResponse({ type: InformeConvivenciaDto })
  getInformeConvivencia(
    @Query() query: InformeConvivenciaQueryDto,
  ): Promise<InformeConvivenciaDto> {
    return this.informesService.getInformeConvivencia(query);
  }

  @Get('mantenimiento')
  @Roles(
    Role.ADMIN_SISTEMA,
    Role.COORDINACION_BIENESTAR,
    Role.ADMIN_FUNDACION,
    Role.TECNICO_MANTENIMIENTO,
  )
  @ApiOperation({ summary: 'Generar informe consolidado de mantenimiento' })
  @ApiOkResponse({ type: InformeMantenimientoDto })
  getInformeMantenimiento(
    @Query() query: InformeMantenimientoQueryDto,
  ): Promise<InformeMantenimientoDto> {
    return this.informesService.getInformeMantenimiento(query);
  }
}
