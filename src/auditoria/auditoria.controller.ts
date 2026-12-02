import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { Role } from "../common/enums/roles.enum";
import { AuditoriaPageDto } from "./dto/auditoria-page.dto";
import { AuditoriaQueryDto } from "./dto/auditoria-query.dto";
import { AuditoriaService } from "./auditoria.service";

@ApiTags("Auditoría")
@ApiBearerAuth()
@Controller("api/auditoria")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN_SISTEMA)
export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  @Get()
  @ApiOperation({ summary: "Consultar el historial de auditoría paginado" })
  @ApiOkResponse({ type: AuditoriaPageDto })
  findAll(@Query() query: AuditoriaQueryDto): Promise<AuditoriaPageDto> {
    return this.auditoriaService.findAll(query);
  }
}
