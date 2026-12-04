import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { CreateAsignacionCamaDto } from "./dto/create-asignacion-cama.dto";
import { AsignacionActivaEstudianteDto } from "./dto/asignacion-activa-estudiante.dto";
import { AsignacionCama } from "./entities/asignacion-cama.entity";
import { AsignacionesService } from "./asignaciones.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { Role } from "../common/enums/roles.enum";
import { Request } from "express";

interface AuthenticatedRequest extends Request {
  user: { id: string };
}

@ApiTags("Asignaciones")
@ApiBearerAuth()
@Controller("api")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(
  Role.ADMIN_SISTEMA,
  Role.COORDINACION_BIENESTAR,
  Role.ADMIN_FUNDACION,
  Role.MONITORA,
)
export class AsignacionesController {
  constructor(private readonly asignacionesService: AsignacionesService) {}

  @Post("asignaciones")
  @ApiOperation({ summary: "Asignar una cama disponible a un estudiante" })
  @ApiCreatedResponse({ type: AsignacionCama })
  @ApiConflictResponse({
    description: "La cama no está disponible para asignación",
  })
  @ApiNotFoundResponse({ description: "La cama no existe" })
  create(
    @Body() createAsignacionDto: CreateAsignacionCamaDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<AsignacionCama> {
    return this.asignacionesService.create(
      createAsignacionDto,
      request.user.id,
    );
  }

  @Get("asignaciones/historial")
  @ApiOperation({ summary: "Consultar el historial general de asignaciones" })
  @ApiOkResponse({ type: AsignacionCama, isArray: true })
  findAllHistory(): Promise<AsignacionCama[]> {
    return this.asignacionesService.findAllHistory();
  }

  @Get("asignaciones/estudiante/:estudianteId/activa")
  @ApiOperation({
    summary:
      "Consultar la asignación de cama activa de un estudiante por UUID o documento",
  })
  @ApiOkResponse({ type: AsignacionActivaEstudianteDto })
  @ApiNotFoundResponse({
    description: "El estudiante no existe o no tiene una asignación activa",
  })
  @ApiConflictResponse({ description: "El estudiante está dado de baja" })
  findActiveByStudent(
    @Param("estudianteId") estudianteId: string,
  ): Promise<AsignacionActivaEstudianteDto> {
    return this.asignacionesService.findActiveByStudent(estudianteId);
  }

  @Get("asignaciones/:id")
  @ApiOperation({ summary: "Consultar una asignación por su identificador" })
  @ApiOkResponse({ type: AsignacionCama })
  @ApiNotFoundResponse({ description: "La asignación no existe" })
  findOne(@Param("id") id: string): Promise<AsignacionCama> {
    return this.asignacionesService.findOne(id);
  }

  @Get("camas/:id/historial")
  @ApiOperation({ summary: "Consultar el historial de una cama" })
  @ApiOkResponse({ type: AsignacionCama, isArray: true })
  findHistoryByBed(@Param("id") camaId: string): Promise<AsignacionCama[]> {
    return this.asignacionesService.findHistoryByBed(camaId);
  }
}
