import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { DataSource, EntityManager, IsNull, Repository } from 'typeorm';
import { AuthService } from '../auth/auth.service';
import { Rol } from '../auth/entities/rol.entity';
import { Usuario } from '../auth/entities/usuario.entity';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { OperacionAuditoria } from '../auditoria/enums/operacion-auditoria.enum';
import { AsignacionCama } from '../asignaciones/entities/asignacion-cama.entity';
import { Role } from '../common/enums/roles.enum';
import { Aspirante } from '../aspirantes/entities/aspirante.entity';
import { EntradaListaEspera } from '../lista-espera/entities/entrada-lista-espera.entity';
import { EstadoListaEspera } from '../lista-espera/enums/estado-lista-espera.enum';
import { CreateSolicitudDto } from './dto/create-solicitud.dto';
import { RetireApplicantDto } from './dto/retire-applicant.dto';
import { UpdateSolicitudEstadoDto } from './dto/update-solicitud-estado.dto';
import { ConsultaEstadoSolicitudDto } from './dto/consulta-estado-solicitud.dto';
import { Solicitud } from './entities/solicitud.entity';
import { EstadoSolicitud } from './enums/estado-solicitud.enum';

@Injectable()
export class SolicitudesService {
  constructor(
    @InjectRepository(Solicitud)
    private readonly solicitudesRepository: Repository<Solicitud>,
    private readonly dataSource: DataSource,
    private readonly authService: AuthService,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  async create(
    createSolicitudDto: CreateSolicitudDto,
  ): Promise<Solicitud & { confirmationEmailSent: boolean }> {
    const correo = createSolicitudDto.correo.trim().toLowerCase();
    const numeroDocumento = createSolicitudDto.numeroDocumento.trim();
    const created = await this.dataSource.transaction(async (manager) => {
      const solicitudes = manager.getRepository(Solicitud);
      const usuarios = manager.getRepository(Usuario);
      const existingSolicitud = await solicitudes.findOne({ where: { numeroDocumento } });
      if (existingSolicitud) {
        throw new ConflictException('Ya existe una solicitud para el documento proporcionado.');
      }
      const existingAccount = await usuarios.findOne({
        where: [{ correo }, { numeroDocumento }],
      });
      if (existingAccount) {
        throw new ConflictException('Ya existe una cuenta con el correo o documento proporcionado.');
      }

      const role = await manager.getRepository(Rol).findOne({
        where: { nombre: Role.ASPIRANTE_RESIDENTE },
      });
      if (!role) throw new InternalServerErrorException('No está configurado el rol de aspirante.');

      let radicado = '';
      for (let attempt = 0; attempt < 10; attempt += 1) {
        radicado = `SM-${new Date().getFullYear()}-${randomBytes(5).toString('hex').toUpperCase()}`;
        const existingRadicado = await solicitudes.findOne({ where: { radicado } });
        if (!existingRadicado) break;
        radicado = '';
      }
      if (!radicado) throw new InternalServerErrorException('No fue posible generar el radicado de la solicitud.');

      const solicitud = await solicitudes.save(solicitudes.create({
        ...createSolicitudDto,
        correo,
        numeroDocumento,
        radicado,
      }));
      const usuario = usuarios.create({
        correo,
        numeroDocumento,
        passwordHash: null,
        activo: false,
        tokenVersion: 0,
        passwordSetupTokenHash: null,
        passwordSetupTokenExpiresAt: null,
        solicitud,
        roles: [role],
      });
      await usuarios.save(usuario);
      return solicitud;
    });

    const confirmationEmailSent = await this.authService.sendApplicationReceived(
      created.correo,
      `${created.nombres} ${created.apellidos}`,
      created.radicado,
    );
    return { ...created, confirmationEmailSent };
  }

  async checkPublicStatus({ radicado, correo }: ConsultaEstadoSolicitudDto) {
    const solicitud = await this.solicitudesRepository.findOne({ where: { radicado, correo } });
    if (!solicitud) throw new NotFoundException('No encontramos una solicitud con esos datos. Verifica el radicado y el correo.');
    return { radicado: solicitud.radicado, estado: solicitud.estado, createdAt: solicitud.createdAt };
  }

  findAll(): Promise<Solicitud[]> {
    return this.solicitudesRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Solicitud> {
    const solicitud = await this.solicitudesRepository.findOne({ where: { id } });
    if (!solicitud) {
      throw new NotFoundException(`No existe una solicitud con el identificador ${id}`);
    }
    return solicitud;
  }

  async findMine(usuarioId: string): Promise<Solicitud> {
    const usuario = await this.dataSource.getRepository(Usuario).findOne({
      where: { id: usuarioId },
      relations: { solicitud: true },
    });
    if (!usuario?.solicitud) throw new NotFoundException('Tu cuenta no tiene una solicitud asociada.');
    return usuario.solicitud;
  }

  async updateStatus(id: string, { estado }: UpdateSolicitudEstadoDto): Promise<Solicitud & { accountSetupEmailSent?: boolean }> {
    const solicitud = await this.findOne(id);
    if (solicitud.estado === estado) return solicitud;

    const transitions: Record<EstadoSolicitud, EstadoSolicitud[]> = {
      [EstadoSolicitud.PENDIENTE]: [EstadoSolicitud.EN_REVISION, EstadoSolicitud.CANCELADA],
      [EstadoSolicitud.EN_REVISION]: [EstadoSolicitud.APROBADA, EstadoSolicitud.RECHAZADA],
      [EstadoSolicitud.APROBADA]: [],
      [EstadoSolicitud.RECHAZADA]: [],
      [EstadoSolicitud.CANCELADA]: [],
    };
    if (!transitions[solicitud.estado].includes(estado)) {
      throw new ConflictException(`No se puede cambiar una solicitud de ${solicitud.estado} a ${estado}.`);
    }
    solicitud.estado = estado;
    const updated = await this.solicitudesRepository.save(solicitud);
    if (estado === EstadoSolicitud.APROBADA) {
      const accountSetupEmailSent = await this.authService.sendApprovedApplicantSetup(updated);
      return { ...updated, accountSetupEmailSent };
    }
    return updated;
  }

  async retireSolicitud(
    id: string,
    { motivo }: RetireApplicantDto,
    usuarioAdminId: string,
  ): Promise<Solicitud> {
    return this.dataSource.transaction(async (manager) => {
      const solicitud = await manager.getRepository(Solicitud).findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!solicitud) {
        throw new NotFoundException(`No existe una solicitud con el identificador ${id}`);
      }

      const usuario = await manager.getRepository(Usuario).findOne({
        where: { solicitud: { id } },
      });
      const aspirante = usuario
        ? await manager.getRepository(Aspirante).findOne({
          where: { usuarioId: usuario.id },
        })
        : null;

      await this.retireRelatedRecords(manager, {
        solicitud,
        aspirante,
        usuario,
        motivo,
        usuarioAdminId,
      });
      return solicitud;
    });
  }

  async retireAspirante(
    id: string,
    { motivo }: RetireApplicantDto,
    usuarioAdminId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const aspirante = await manager.getRepository(Aspirante).findOne({
        where: { id },
      });
      if (!aspirante) {
        throw new NotFoundException(`No existe un aspirante con el identificador ${id}`);
      }

      const usuario = aspirante.usuarioId
        ? await manager.getRepository(Usuario).findOne({
          where: { id: aspirante.usuarioId },
          relations: { solicitud: true },
        })
        : null;
      const solicitud = usuario?.solicitud
        ? await manager.getRepository(Solicitud).findOne({
          where: { id: usuario.solicitud.id },
          lock: { mode: 'pessimistic_write' },
        })
        : null;

      await this.retireRelatedRecords(manager, {
        solicitud,
        aspirante,
        usuario,
        motivo,
        usuarioAdminId,
      });
    });
  }

  async permanentlyDeleteSolicitud(id: string, usuarioAdminId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const solicitud = await manager.getRepository(Solicitud).findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!solicitud) {
        throw new NotFoundException(`No existe una solicitud con el identificador ${id}`);
      }
      if (![EstadoSolicitud.APROBADA, EstadoSolicitud.RECHAZADA, EstadoSolicitud.CANCELADA].includes(solicitud.estado)) {
        throw new ConflictException('Solo se pueden eliminar solicitudes aprobadas, rechazadas o canceladas.');
      }

      const usuario = await manager.getRepository(Usuario).findOne({
        where: { solicitud: { id } },
        relations: { roles: true },
      });
      const aspirante = usuario
        ? await manager.getRepository(Aspirante).findOne({
          where: { usuarioId: usuario.id },
          lock: { mode: 'pessimistic_write' },
        })
        : await manager.getRepository(Aspirante).findOne({
          where: { numDoc: solicitud.numeroDocumento },
          lock: { mode: 'pessimistic_write' },
        });
      if (!usuario && aspirante?.usuarioId) {
        throw new ConflictException('No se pudo verificar la cuenta vinculada a la ficha de aspirante.');
      }

      await this.deleteSolicitudRecords(manager, {
        solicitud,
        aspirante,
        usuario,
        usuarioAdminId,
      });
    });
  }

  async permanentlyDeleteAspirante(id: string, usuarioAdminId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const aspirante = await manager.getRepository(Aspirante).findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!aspirante) {
        throw new NotFoundException(`No existe un aspirante con el identificador ${id}`);
      }
      if (aspirante.activo) {
        throw new ConflictException('Primero debes dar de baja al aspirante antes de eliminar su ficha.');
      }

      const usuario = aspirante.usuarioId
        ? await manager.getRepository(Usuario).findOne({
          where: { id: aspirante.usuarioId },
          relations: { roles: true, solicitud: true },
        })
        : null;
      if (aspirante.usuarioId && !usuario) {
        throw new ConflictException('No se pudo verificar la cuenta vinculada al aspirante.');
      }
      const solicitud = usuario?.solicitud
        ? await manager.getRepository(Solicitud).findOne({
          where: { id: usuario.solicitud.id },
          lock: { mode: 'pessimistic_write' },
        })
        : null;

      if (solicitud && ![
        EstadoSolicitud.APROBADA,
        EstadoSolicitud.RECHAZADA,
        EstadoSolicitud.CANCELADA,
      ].includes(solicitud.estado)) {
        throw new ConflictException('La solicitud vinculada aún no está aprobada ni archivada.');
      }

      await this.deleteSolicitudRecords(manager, {
        solicitud,
        aspirante,
        usuario,
        usuarioAdminId,
      });
    });
  }

  private async deleteSolicitudRecords(
    manager: EntityManager,
    records: {
      solicitud: Solicitud | null;
      aspirante: Aspirante | null;
      usuario: Usuario | null;
      usuarioAdminId: string;
    },
  ): Promise<void> {
    const { solicitud, aspirante, usuario, usuarioAdminId } = records;
    if (aspirante?.activo) {
      throw new ConflictException('Primero debes dar de baja al aspirante antes de eliminar sus datos.');
    }
    if (usuario && (
      usuario.roles.length !== 1 ||
      usuario.roles[0].nombre !== Role.ASPIRANTE_RESIDENTE
    )) {
      throw new ConflictException('No se puede eliminar una cuenta que tiene otros roles asignados.');
    }

    if (aspirante) {
      const relatedIds = [aspirante.id, usuario?.id ?? aspirante.id];
      const linkedRecords: Array<{ query: string; parameters: unknown[] }> = [
        {
          query: 'SELECT 1 FROM asignaciones_cama WHERE estudiante_id IN (?, ?) LIMIT 1',
          parameters: relatedIds,
        },
        {
          query: 'SELECT 1 FROM contratos WHERE residente_id IN (?, ?) LIMIT 1',
          parameters: relatedIds,
        },
        {
          query: 'SELECT 1 FROM pagos WHERE residente_id IN (?, ?) LIMIT 1',
          parameters: relatedIds,
        },
        {
          query: 'SELECT 1 FROM becas WHERE estudiante_id IN (?, ?) OR residente_id IN (?, ?) OR numero_documento = ? LIMIT 1',
          parameters: [...relatedIds, ...relatedIds, aspirante.numDoc],
        },
        {
          query: 'SELECT 1 FROM check_ins WHERE estudiante_id IN (?, ?) LIMIT 1',
          parameters: relatedIds,
        },
        {
          query: 'SELECT 1 FROM incidentes_implicados WHERE numero_documento = ? LIMIT 1',
          parameters: [aspirante.numDoc],
        },
      ];
      for (const linkedRecord of linkedRecords) {
        const rows: unknown[] = await manager.query(linkedRecord.query, linkedRecord.parameters);
        if (rows.length) {
          throw new ConflictException(
            'No se puede eliminar la ficha porque tiene asignaciones o historial de alojamiento, contratos, pagos, becas o incidentes.',
          );
        }
      }
    }

    const relatedActorId = aspirante?.id ?? usuario?.id;
    if (relatedActorId) {
      const actorIds = [usuario?.id ?? relatedActorId, relatedActorId];
      const userRecords: Array<{ query: string; parameters: unknown[] }> = [
        {
          query: 'SELECT 1 FROM incidentes WHERE reportado_por IN (?, ?) LIMIT 1',
          parameters: actorIds,
        },
        {
          query: 'SELECT 1 FROM tickets_mantenimiento WHERE reportado_por_id IN (?, ?) LIMIT 1',
          parameters: actorIds,
        },
      ];
      for (const userRecord of userRecords) {
        const rows: unknown[] = await manager.query(userRecord.query, userRecord.parameters);
        if (rows.length) {
          throw new ConflictException(
            'No se puede eliminar la cuenta porque aparece como responsable en reportes del sistema.',
          );
        }
      }
    }

    if (!solicitud && !aspirante) {
      throw new NotFoundException('No encontramos una solicitud o ficha de aspirante vinculada.');
    }

    if (aspirante) {
      await this.auditoriaService.registrar(manager, {
        usuarioId: usuarioAdminId,
        operacion: OperacionAuditoria.BAJA,
        recurso: 'ASPIRANTE',
        recursoId: aspirante.id,
      });
      await manager.query('DELETE FROM lista_espera WHERE aspirante_id = ?', [aspirante.id]);
      await manager.query('DELETE FROM aspirantes WHERE id = ?', [aspirante.id]);
    }
    if (usuario) {
      await manager.query('DELETE FROM usuarios_roles WHERE usuario_id = ?', [usuario.id]);
      await manager.query('DELETE FROM usuarios WHERE id = ?', [usuario.id]);
    }
    if (solicitud) {
      await this.auditoriaService.registrar(manager, {
        usuarioId: usuarioAdminId,
        operacion: OperacionAuditoria.BAJA,
        recurso: 'SOLICITUD',
        recursoId: solicitud.id,
      });
      await manager.query('DELETE FROM solicitudes WHERE id = ?', [solicitud.id]);
    }
  }

  private async retireRelatedRecords(
    manager: EntityManager,
    records: {
      solicitud: Solicitud | null;
      aspirante: Aspirante | null;
      usuario: Usuario | null;
      motivo: string;
      usuarioAdminId: string;
    },
  ): Promise<void> {
    const { solicitud, aspirante, usuario, motivo, usuarioAdminId } = records;
    if (!solicitud && !aspirante) {
      throw new NotFoundException('No encontramos una solicitud o ficha de aspirante vinculada.');
    }
    if (solicitud?.estado === EstadoSolicitud.CANCELADA || solicitud?.estado === EstadoSolicitud.RECHAZADA) {
      throw new ConflictException('Esta solicitud ya está cerrada y no se puede dar de baja nuevamente.');
    }
    if (aspirante && !aspirante.activo) {
      throw new ConflictException('Este aspirante ya fue dado de baja.');
    }

    if (aspirante) {
      const aspiranteRepository = manager.getRepository(Aspirante);
      const lockedAspirante = await aspiranteRepository.findOne({
        where: { id: aspirante.id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!lockedAspirante) {
        throw new NotFoundException(`No existe un aspirante con el identificador ${aspirante.id}`);
      }
      if (!lockedAspirante.activo) {
        throw new ConflictException('Este aspirante ya fue dado de baja.');
      }

      const asignacionActiva = await manager.getRepository(AsignacionCama).findOne({
        where: { estudianteId: lockedAspirante.id, fechaFinalizacion: IsNull() },
      });
      if (asignacionActiva) {
        throw new ConflictException(
          'No se puede dar de baja a un aspirante con habitación asignada. Registra primero su salida.',
        );
      }

      const entradaLista = await manager.getRepository(EntradaListaEspera).findOne({
        where: { aspiranteId: lockedAspirante.id },
      });
      if (entradaLista) {
        entradaLista.estado = EstadoListaEspera.RETIRADO;
        await manager.getRepository(EntradaListaEspera).save(entradaLista);
      }

      lockedAspirante.activo = false;
      lockedAspirante.motivoBaja = motivo;
      lockedAspirante.fechaBaja = new Date();
      await aspiranteRepository.save(lockedAspirante);
      await this.auditoriaService.registrar(manager, {
        usuarioId: usuarioAdminId,
        operacion: OperacionAuditoria.BAJA,
        recurso: 'ASPIRANTE',
        recursoId: lockedAspirante.id,
      });
    }

    if (usuario) {
      usuario.activo = false;
      usuario.tokenVersion += 1;
      usuario.passwordSetupTokenHash = null;
      usuario.passwordSetupTokenExpiresAt = null;
      await manager.getRepository(Usuario).save(usuario);
    }

    if (solicitud) {
      solicitud.estado = EstadoSolicitud.CANCELADA;
      solicitud.motivoCancelacion = motivo;
      solicitud.fechaCancelacion = new Date();
      await manager.getRepository(Solicitud).save(solicitud);
      await this.auditoriaService.registrar(manager, {
        usuarioId: usuarioAdminId,
        operacion: OperacionAuditoria.BAJA,
        recurso: 'SOLICITUD',
        recursoId: solicitud.id,
      });
    }
  }
}
