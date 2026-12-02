import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { UploadedEvidenceFile } from '../inventario/interfaces/uploaded-evidence-file.interface';
import { CreateIncidenteDto } from './dto/create-incidente.dto';
import { Incidente } from './entities/incidente.entity';
import { IncidentesService } from './incidentes.service';

const staffRoles = [Role.ADMIN_SISTEMA, Role.COORDINACION_BIENESTAR, Role.MONITORA];

@ApiTags('Incidentes')
@ApiBearerAuth()
@Controller('api/incidentes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...staffRoles)
export class IncidentesController {
  constructor(private readonly incidentesService: IncidentesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar incidentes con implicados e historial' })
  @ApiOkResponse({ type: Incidente, isArray: true })
  findAll(
    @Query('categoria') categoria?: string,
    @Query('gravedad') gravedad?: string,
    @Query('estado') estado?: string,
  ): Promise<Incidente[]> {
    return this.incidentesService.findAll({ categoria, gravedad, estado });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar un incidente con implicados e historial' })
  @ApiOkResponse({ type: Incidente })
  findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<Incidente> {
    return this.incidentesService.findOne(id);
  }

  @Post()
  @UseInterceptors(FileInterceptor('evidencia'))
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiOperation({ summary: 'Registrar un incidente y sus implicados' })
  @ApiCreatedResponse({ type: Incidente })
  create(
    @Body() dto: CreateIncidenteDto,
    @UploadedFile() file?: UploadedEvidenceFile,
  ): Promise<Incidente> {
    return this.incidentesService.create(dto, file);
  }
}

@ApiTags('Incidentes')
@ApiBearerAuth()
@Controller('api/residentes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...staffRoles)
export class ResidentIncidentesController {
  constructor(private readonly incidentesService: IncidentesService) {}

  @Get(':residenteId/incidentes')
  @ApiOperation({ summary: 'Consultar historial de incidentes por documento del residente' })
  @ApiOkResponse({ type: Incidente, isArray: true })
  findByResident(@Param('residenteId') residenteId: string): Promise<Incidente[]> {
    return this.incidentesService.findByResident(residenteId);
  }
}
