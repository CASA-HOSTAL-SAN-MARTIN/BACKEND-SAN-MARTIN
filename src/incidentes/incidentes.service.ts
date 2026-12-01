import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { DataSource } from "typeorm";
import { CreateIncidenteDto } from "./create-incidente.dto";

export interface Incidente extends CreateIncidenteDto {
  id: string;
}

interface FilaIncidente {
  id: string;
  descripcion: string;
  fecha: string;
  residenteId: string;
}

@Injectable()
export class IncidentesService {
  constructor(private readonly db: DataSource) {}

  async registrar(dto: CreateIncidenteDto): Promise<Incidente> {
    const { descripcion, fecha, residentesIds } = dto;
    const id = randomUUID();
    return this.db.transaction(async (tx) => {
      const marcas = residentesIds.map(() => "?").join(", ");
      const conocidos: { id: string }[] = await tx.query(
        `SELECT DISTINCT residente_id AS id FROM contratos WHERE residente_id IN (${marcas})`,
        residentesIds,
      );
      if (conocidos.length !== residentesIds.length) {
        throw new BadRequestException(
          "Uno o más residentes no figuran en los contratos.",
        );
      }
      await tx.query(
        "INSERT INTO incidentes (id, descripcion, fecha) VALUES (?, ?, ?)",
        [id, descripcion, fecha],
      );
      const pares = conocidos.map(() => "(?, ?)").join(", ");
      await tx.query(
        `INSERT INTO incidente_residentes (incidente_id, residente_id) VALUES ${pares}`,
        conocidos.flatMap((residente) => [id, residente.id]),
      );
      return {
        id,
        descripcion,
        fecha,
        residentesIds: conocidos.map((residente) => residente.id).sort(),
      };
    });
  }

  listar(): Promise<Incidente[]> {
    return this.consultar("", []);
  }

  async obtener(id: string): Promise<Incidente> {
    const [incidente] = await this.consultar("WHERE i.id = ?", [id]);
    if (!incidente) throw new NotFoundException("Incidente no encontrado.");
    return incidente;
  }

  historial(residenteId: string): Promise<Incidente[]> {
    return this.consultar(
      "WHERE EXISTS (SELECT 1 FROM incidente_residentes h WHERE h.incidente_id = i.id AND h.residente_id = ?)",
      [residenteId],
    );
  }

  private async consultar(
    filtro: string,
    parametros: string[],
  ): Promise<Incidente[]> {
    const filas: FilaIncidente[] = await this.db.query(
      `SELECT i.id, i.descripcion, CAST(i.fecha AS CHAR) AS fecha, r.residente_id AS residenteId
       FROM incidentes i JOIN incidente_residentes r ON r.incidente_id = i.id
       ${filtro} ORDER BY i.fecha DESC, i.id, r.residente_id`,
      parametros,
    );
    const incidentes = new Map<string, Incidente>();
    for (const { id, descripcion, fecha, residenteId } of filas) {
      const incidente = incidentes.get(id) ?? {
        id,
        descripcion,
        fecha,
        residentesIds: [],
      };
      incidente.residentesIds.push(residenteId);
      incidentes.set(id, incidente);
    }
    return [...incidentes.values()];
  }
}
