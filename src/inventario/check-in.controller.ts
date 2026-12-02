import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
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
import { CheckInService } from './check-in.service';
import { CreateCheckInDto } from './dto/create-check-in.dto';
import { CreateEvidenciasDto } from './dto/create-evidencias.dto';
import { CheckIn } from './entities/check-in.entity';
import { EvidenciaCheckIn } from './entities/evidencia-check-in.entity';
import { UploadedEvidenceFile } from './interfaces/uploaded-evidence-file.interface';

@ApiTags('Check-in e Inventario')
@ApiBearerAuth()
@Controller('api/check-in')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN_SISTEMA, Role.COORDINACION_BIENESTAR, Role.ADMIN_FUNDACION, Role.MONITORA)
export class CheckInController {
  constructor(private readonly checkInService: CheckInService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar el check-in e inventario inicial de una habitación' })
  @ApiCreatedResponse({ type: CheckIn })
  create(@Body() createCheckInDto: CreateCheckInDto): Promise<CheckIn> {
    return this.checkInService.create(createCheckInDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar registros de check-in con inventario inicial y evidencias' })
  @ApiOkResponse({ type: CheckIn, isArray: true })
  findAll(): Promise<CheckIn[]> {
    return this.checkInService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Consultar un registro de check-in con su inventario inicial y evidencias',
  })
  @ApiOkResponse({ type: CheckIn })
  findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<CheckIn> {
    return this.checkInService.findOne(id);
  }

  @Post(':id/evidencias')
  @UseInterceptors(AnyFilesInterceptor())
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiOperation({ summary: 'Adjuntar fotografías de evidencia a un registro de check-in' })
  @ApiCreatedResponse({ type: EvidenciaCheckIn, isArray: true })
  addEvidencias(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() createEvidenciasDto: CreateEvidenciasDto,
    @UploadedFiles() files?: UploadedEvidenceFile[],
  ): Promise<EvidenciaCheckIn[]> {
    return this.checkInService.addEvidencias(id, createEvidenciasDto, files ?? []);
  }
}
