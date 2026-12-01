import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { CreateReporteDanoDto } from './dto/create-reporte-dano.dto';
import { ReporteDano } from './entities/reporte-dano.entity';
import { ReportesDanosService } from './reportes-danos.service';

@ApiTags('Reportes de daños')
@ApiBearerAuth()
@Controller('api/reportes-danos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportesDanosController {
  constructor(private readonly reportesDanosService: ReportesDanosService) {}

  @Post()
  @Roles(Role.ADMIN_SISTEMA, Role.MONITORA, Role.ASPIRANTE_RESIDENTE)
  @ApiOperation({ summary: 'Registrar un reporte de daño o novedad' })
  @ApiCreatedResponse({ type: ReporteDano })
  create(
    @Body() createReporteDanoDto: CreateReporteDanoDto,
  ): Promise<ReporteDano> {
    return this.reportesDanosService.create(createReporteDanoDto);
  }

  @Get()
  @Roles(
    Role.ADMIN_SISTEMA,
    Role.MONITORA,
    Role.ASPIRANTE_RESIDENTE,
    Role.TECNICO_MANTENIMIENTO,
    Role.ADMIN_FUNDACION,
    Role.COORDINACION_BIENESTAR,
  )
  @ApiOperation({ summary: 'Consultar reportes de daños y novedades' })
  @ApiOkResponse({ type: ReporteDano, isArray: true })
  findAll(): Promise<ReporteDano[]> {
    return this.reportesDanosService.findAll();
  }

  @Get(':id')
  @Roles(
    Role.ADMIN_SISTEMA,
    Role.MONITORA,
    Role.ASPIRANTE_RESIDENTE,
    Role.TECNICO_MANTENIMIENTO,
    Role.ADMIN_FUNDACION,
    Role.COORDINACION_BIENESTAR,
  )
  @ApiOperation({ summary: 'Consultar un reporte de daño por identificador' })
  @ApiOkResponse({ type: ReporteDano })
  findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<ReporteDano> {
    return this.reportesDanosService.findOne(id);
  }
}
