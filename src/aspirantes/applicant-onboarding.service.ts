import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import { Usuario } from '../auth/entities/usuario.entity';
import { AsignacionCama } from '../asignaciones/entities/asignacion-cama.entity';
import { Cama } from '../camas/entities/cama.entity';
import { EntradaListaEspera } from '../lista-espera/entities/entrada-lista-espera.entity';
import { isMysqlDuplicateEntry } from '../common/database/is-mysql-duplicate-entry';
import { CompleteApplicantProfileDto } from './dto/complete-applicant-profile.dto';
import { Aspirante } from './entities/aspirante.entity';

@Injectable()
export class ApplicantOnboardingService {
  constructor(private readonly dataSource: DataSource) {}

  async getStatus(usuarioId: string) {
    const usuario = await this.dataSource.getRepository(Usuario).findOne({
      where: { id: usuarioId },
      relations: { solicitud: true },
    });
    if (!usuario?.solicitud) {
      throw new NotFoundException('Tu cuenta no tiene una solicitud asociada.');
    }

    const aspirante = await this.dataSource.getRepository(Aspirante).findOne({
      where: { usuarioId },
    });
    const listaEspera = aspirante
      ? await this.dataSource.getRepository(EntradaListaEspera).findOne({
          where: { aspiranteId: aspirante.id },
        })
      : null;
    const assignment = aspirante
      ? await this.dataSource.getRepository(AsignacionCama).findOne({
          where: { estudianteId: aspirante.id, fechaFinalizacion: IsNull() },
        })
      : null;
    const cama = assignment
      ? await this.dataSource.getRepository(Cama).findOne({
          where: { id: assignment.camaId },
          relations: { habitacion: true },
        })
      : null;

    return {
      solicitud: usuario.solicitud,
      aspirante: aspirante
        ? {
            id: aspirante.id,
            nombreCompleto: aspirante.nombreCompleto,
            numDoc: aspirante.numDoc,
            programa: aspirante.programa,
            promedio: aspirante.promedio,
            edad: aspirante.edad,
            esMenorDeEdad: aspirante.edad < 18,
          }
        : null,
      listaEspera: listaEspera
        ? {
            id: listaEspera.id,
            estado: listaEspera.estado,
            createdAt: listaEspera.createdAt,
          }
        : null,
      asignacion:
        assignment && cama
          ? {
              camaId: cama.id,
              habitacionNumero: cama.habitacion.numero,
              fechaAsignacion: assignment.fechaAsignacion,
            }
          : null,
    };
  }

  async completeProfile(usuarioId: string, dto: CompleteApplicantProfileDto) {
    try {
      await this.dataSource.transaction(async (manager) => {
        const usuario = await manager.getRepository(Usuario).findOne({
          where: { id: usuarioId },
          relations: { solicitud: true },
        });
        if (!usuario?.solicitud) {
          throw new NotFoundException('Tu cuenta no tiene una solicitud asociada.');
        }
        if (usuario.solicitud.estado !== 'aprobada') {
          throw new ConflictException(
            'Solo puedes completar tu perfil cuando tu solicitud haya sido aprobada.',
          );
        }

        const aspirantes = manager.getRepository(Aspirante);
        let aspirante = await aspirantes.findOne({ where: { usuarioId } });
        if (!aspirante) {
          const matches = await aspirantes.find({
            where: { numDoc: usuario.solicitud.numeroDocumento },
          });
          if (matches.length > 1) {
            throw new ConflictException(
              'No fue posible vincular tu ficha automáticamente. Contacta a Bienestar Universitario.',
            );
          }
          aspirante = matches[0] ?? aspirantes.create();
        }
        if (aspirante.usuarioId && aspirante.usuarioId !== usuarioId) {
          throw new ConflictException('La ficha de aspirante ya está vinculada a otra cuenta.');
        }

        aspirante.nombreCompleto = `${usuario.solicitud.nombres} ${usuario.solicitud.apellidos}`.trim();
        aspirante.numDoc = usuario.solicitud.numeroDocumento;
        aspirante.programa = usuario.solicitud.programaAcademico;
        aspirante.edad = dto.edad;
        aspirante.promedio = dto.promedio;
        aspirante.usuarioId = usuarioId;
        const savedAspirante = await aspirantes.save(aspirante);

        const entries = manager.getRepository(EntradaListaEspera);
        const existingEntry = await entries.findOne({
          where: { aspiranteId: savedAspirante.id },
        });
        if (!existingEntry) {
          await entries.save(entries.create({ aspiranteId: savedAspirante.id }));
        }
      });
    } catch (error) {
      if (isMysqlDuplicateEntry(error)) {
        throw new ConflictException(
          'Tu perfil ya fue registrado o está en proceso de registro. Actualiza la página.',
        );
      }
      throw error;
    }

    return this.getStatus(usuarioId);
  }

  async requireAssignedRoom(usuarioId: string): Promise<number> {
    const status = await this.getStatus(usuarioId);
    if (!status.aspirante || !status.asignacion) {
      throw new ForbiddenException(
        'Debes completar tu perfil y esperar la asignación de una habitación para usar este módulo.',
      );
    }
    return status.asignacion.habitacionNumero;
  }
}
