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
import { ApiBearerAuth, ApiConsumes, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { CheckOutService } from './check-out.service';
import { CreateCheckOutDto } from './dto/create-check-out.dto';
import { CheckOut } from './entities/check-out.entity';
import { EvidenciaCheckOut } from './entities/evidencia-check-out.entity';
import { UploadedEvidenceFile } from './interfaces/uploaded-evidence-file.interface';

@ApiTags('Check-out e Inventario')
@ApiBearerAuth()
@Controller('api/check-out')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN_SISTEMA, Role.COORDINACION_BIENESTAR, Role.ADMIN_FUNDACION, Role.MONITORA)
export class CheckOutController {
  constructor(private readonly checkOutService: CheckOutService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar el check-out e inventario de salida' })
  @ApiCreatedResponse({ type: CheckOut })
  create(@Body() dto: CreateCheckOutDto): Promise<CheckOut> {
    return this.checkOutService.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar un registro de check-out' })
  @ApiOkResponse({ type: CheckOut })
  findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<CheckOut> {
    return this.checkOutService.findOne(id);
  }

  @Get(':id/comparacion')
  @ApiOperation({ summary: 'Consultar la comparación entre inventario inicial y de salida' })
  @ApiOkResponse({ description: 'Comparación de inventarios' })
  getComparacion(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.checkOutService.getComparacion(id);
  }

  @Post(':id/evidencias')
  @UseInterceptors(AnyFilesInterceptor())
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Adjuntar evidencias fotográficas al check-out' })
  @ApiCreatedResponse({ type: EvidenciaCheckOut, isArray: true })
  addEvidencias(
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFiles() files?: UploadedEvidenceFile[],
  ): Promise<EvidenciaCheckOut[]> {
    return this.checkOutService.addEvidencias(id, files ?? []);
  }
}
