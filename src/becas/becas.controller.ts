import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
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
import { CreateBecaDto } from './dto/create-beca.dto';
import { UpdateBecaDto } from './dto/update-beca.dto';
import { Beca } from './entities/beca.entity';
import { BecasService } from './becas.service';

@ApiTags('Becas')
@ApiBearerAuth()
@Controller('api/becas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(
  Role.ADMIN_SISTEMA,
  Role.ADMIN_FUNDACION,
  Role.CONTABILIDAD,
  Role.COORDINACION_BIENESTAR,
)
export class BecasController {
  constructor(private readonly becasService: BecasService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar una beca de alojamiento' })
  @ApiCreatedResponse({ type: Beca })
  create(@Body() createBecaDto: CreateBecaDto): Promise<Beca> {
    return this.becasService.create(createBecaDto);
  }

  @Get()
  @ApiOperation({ summary: 'Consultar becas de alojamiento' })
  @ApiOkResponse({ type: Beca, isArray: true })
  findAll(
    @Query('estado') estado?: string,
    @Query('numeroDocumento') numeroDocumento?: string,
  ): Promise<Beca[]> {
    return this.becasService.findAll({ estado, numeroDocumento });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar una beca por identificador' })
  @ApiOkResponse({ type: Beca })
  findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<Beca> {
    return this.becasService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar una beca de alojamiento' })
  @ApiOkResponse({ type: Beca })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateBecaDto: UpdateBecaDto,
  ): Promise<Beca> {
    return this.becasService.update(id, updateBecaDto);
  }
}
