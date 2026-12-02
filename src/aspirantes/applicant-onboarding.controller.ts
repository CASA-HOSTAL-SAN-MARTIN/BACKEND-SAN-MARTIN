import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { ApplicantOnboardingService } from './applicant-onboarding.service';
import { CompleteApplicantProfileDto } from './dto/complete-applicant-profile.dto';

interface AuthenticatedRequest extends Request {
  user: { id: string };
}

@ApiTags('Perfil de aspirante')
@ApiBearerAuth()
@Controller('api/aspirante')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ASPIRANTE_RESIDENTE)
export class ApplicantOnboardingController {
  constructor(
    private readonly applicantOnboardingService: ApplicantOnboardingService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Consultar el avance del perfil y la asignación propia' })
  @ApiOkResponse({ description: 'Estado de solicitud, perfil, lista de espera y cama asignada.' })
  getStatus(@Req() request: AuthenticatedRequest) {
    return this.applicantOnboardingService.getStatus(request.user.id);
  }

  @Post('perfil')
  @ApiOperation({ summary: 'Completar el perfil y entrar a la lista de espera' })
  @ApiOkResponse({ description: 'Perfil guardado y estado de alojamiento actualizado.' })
  completeProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CompleteApplicantProfileDto,
  ) {
    return this.applicantOnboardingService.completeProfile(request.user.id, dto);
  }
}
