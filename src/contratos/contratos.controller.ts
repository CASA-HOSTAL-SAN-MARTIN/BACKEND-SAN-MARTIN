import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Put,
  UseGuards,
} from "@nestjs/common";
import { Request } from "express";
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { CreateContratoDto } from "./dto/create-contrato.dto";
import { UpdateContratoDto } from "./dto/update-contrato.dto";
import { Contrato } from "./entities/contrato.entity";
import { ContratosService } from "./contratos.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { Role } from "../common/enums/roles.enum";

interface AuthenticatedRequest extends Request {
  user: { id: string };
}

@ApiTags("Contratos")
@ApiBearerAuth()
@Controller("api/contratos")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN_SISTEMA, Role.ADMIN_FUNDACION, Role.CONTABILIDAD)
export class ContratosController {
  constructor(private readonly contratosService: ContratosService) {}

  @Post()
  @ApiOperation({ summary: "Registrar un contrato de alojamiento" })
  @ApiCreatedResponse({ type: Contrato })
  create(
    @Body() createContratoDto: CreateContratoDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<Contrato> {
    return this.contratosService.create(createContratoDto, request.user.id);
  }

  @Get()
  @ApiOperation({ summary: "Consultar contratos registrados" })
  @ApiOkResponse({ type: Contrato, isArray: true })
  findAll(): Promise<Contrato[]> {
    return this.contratosService.findAll();
  }

  @Get(":id")
  @ApiOperation({ summary: "Consultar un contrato por identificador" })
  @ApiOkResponse({ type: Contrato })
  findOne(@Param("id", new ParseUUIDPipe()) id: string): Promise<Contrato> {
    return this.contratosService.findOne(id);
  }

  @Put(":id")
  @ApiOperation({ summary: "Actualizar un contrato de alojamiento" })
  @ApiOkResponse({ type: Contrato })
  update(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() updateContratoDto: UpdateContratoDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<Contrato> {
    return this.contratosService.update(id, updateContratoDto, request.user.id);
  }
}
