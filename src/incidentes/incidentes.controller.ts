import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { Role } from "../common/enums/roles.enum";
import { CreateIncidenteDto } from "./create-incidente.dto";
import { IncidentesService } from "./incidentes.service";

@ApiTags("Convivencia")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(
  Role.ADMIN_SISTEMA,
  Role.ADMIN_FUNDACION,
  Role.COORDINACION_BIENESTAR,
  Role.MONITORA,
)
@Controller("api")
export class IncidentesController {
  constructor(private readonly incidentes: IncidentesService) {}

  @Post("incidentes")
  @ApiOperation({
    summary: "Registrar un incidente y los residentes involucrados",
  })
  registrar(@Body() dto: CreateIncidenteDto) {
    return this.incidentes.registrar(dto);
  }

  @Get("incidentes")
  listar() {
    return this.incidentes.listar();
  }

  @Get("incidentes/:id")
  obtener(@Param("id", ParseUUIDPipe) id: string) {
    return this.incidentes.obtener(id);
  }

  @Get("residentes/:id/incidentes")
  historial(@Param("id") id: string) {
    return this.incidentes.historial(id);
  }
}
