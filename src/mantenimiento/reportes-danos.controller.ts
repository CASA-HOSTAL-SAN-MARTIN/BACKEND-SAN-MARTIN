import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Req,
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
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { ApplicantOnboardingService } from '../aspirantes/applicant-onboarding.service';
import { UploadedEvidenceFile } from '../inventario/interfaces/uploaded-evidence-file.interface';
import { CreateReporteDanoDto } from './dto/create-reporte-dano.dto';
import { TicketMantenimiento } from './entities/ticket-mantenimiento.entity';
import { MantenimientoService } from './mantenimiento.service';

interface AuthenticatedRequest extends Request {
  user: { id: string; roles: Role[] };
}

@ApiTags('Reportes de daños')
@ApiBearerAuth()
@Controller('api/reportes-danos/tickets')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ASPIRANTE_RESIDENTE, Role.MONITORA)
export class ReportesDanosController {
  constructor(
    private readonly mantenimientoService: MantenimientoService,
    private readonly applicantOnboardingService: ApplicantOnboardingService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar reportes propios o todos los reportes para monitoras' })
  @ApiOkResponse({ type: TicketMantenimiento, isArray: true })
  async findAll(@Req() request: AuthenticatedRequest): Promise<TicketMantenimiento[]> {
    const isMonitor = request.user.roles.includes(Role.MONITORA);
    if (!isMonitor) {
      await this.applicantOnboardingService.requireAssignedRoom(request.user.id);
    }
    return this.mantenimientoService.findReports(isMonitor ? undefined : request.user.id);
  }

  @Post()
  @UseInterceptors(FileInterceptor('evidencia', { limits: { fileSize: 5 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Crear un reporte de daño como ticket de mantenimiento' })
  @ApiCreatedResponse({ type: TicketMantenimiento })
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateReporteDanoDto,
    @UploadedFile() file?: UploadedEvidenceFile,
  ): Promise<TicketMantenimiento> {
    if (file && !file.mimetype?.toLowerCase().startsWith('image/')) {
      throw new BadRequestException('La evidencia debe ser una imagen válida.');
    }
    if (request.user.roles.includes(Role.ASPIRANTE_RESIDENTE)) {
      const roomNumber = await this.applicantOnboardingService.requireAssignedRoom(
        request.user.id,
      );
      dto.habitacion = `Habitación ${roomNumber}`;
    }
    return this.mantenimientoService.createReport(dto, request.user.id, file);
  }
}
