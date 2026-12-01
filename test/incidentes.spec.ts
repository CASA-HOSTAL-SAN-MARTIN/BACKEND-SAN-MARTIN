import { BadRequestException, NotFoundException } from "@nestjs/common";
import { validate } from "class-validator";
import { DatabaseSync } from "node:sqlite";
import { DataSource } from "typeorm";
import { CreateIncidenteDto } from "../src/incidentes/create-incidente.dto";
import { IncidentesService } from "../src/incidentes/incidentes.service";

describe("Incidentes de convivencia", () => {
  let sql: DatabaseSync;
  let service: IncidentesService;
  const datos = {
    fecha: "2026-12-01",
    descripcion: "Discusión en la zona común",
    residentesIds: ["A", "B"],
  };

  beforeEach(() => {
    sql = new DatabaseSync(":memory:");
    sql.exec(`
      CREATE TABLE contratos (residente_id TEXT);
      INSERT INTO contratos VALUES ('A'), ('B'), ('C');
      CREATE TABLE incidentes (id TEXT PRIMARY KEY, descripcion TEXT NOT NULL, fecha TEXT NOT NULL);
      CREATE TABLE incidente_residentes (
        incidente_id TEXT REFERENCES incidentes(id), residente_id TEXT,
        PRIMARY KEY (incidente_id, residente_id)
      );
    `);
    const query = async (sentencia: string, valores: string[]) => {
      const stmt = sql.prepare(sentencia);
      return sentencia.trimStart().startsWith("SELECT")
        ? stmt.all(...valores)
        : stmt.run(...valores);
    };
    const transaction = async (
      trabajo: (tx: { query: typeof query }) => Promise<unknown>,
    ) => {
      sql.exec("BEGIN");
      try {
        const resultado = await trabajo({ query });
        sql.exec("COMMIT");
        return resultado;
      } catch (error) {
        sql.exec("ROLLBACK");
        throw error;
      }
    };
    service = new IncidentesService({
      query,
      transaction,
    } as unknown as DataSource);
  });

  afterEach(() => sql.close());

  it("registra, recupera y filtra sin perder a los demás involucrados", async () => {
    const uno = await service.registrar(datos);
    const dos = await service.registrar({
      ...datos,
      fecha: "2026-11-01",
      residentesIds: ["B"],
    });
    expect(await service.obtener(uno.id)).toEqual({ ...datos, id: uno.id });
    expect(await service.listar()).toEqual([uno, dos]);
    expect(await service.historial("A")).toEqual([uno]);
    expect(await service.historial("B")).toEqual([uno, dos]);
    expect(await service.historial("C")).toEqual([]);
  });

  it("rechaza residentes desconocidos y devuelve 404 para un incidente inexistente", async () => {
    await expect(
      service.registrar({ ...datos, residentesIds: ["A", "X"] }),
    ).rejects.toThrow(BadRequestException);
    expect(await service.listar()).toEqual([]);
    await expect(service.obtener("inexistente")).rejects.toThrow(
      NotFoundException,
    );
  });

  it("revierte el incidente si falla el guardado de sus asociaciones", async () => {
    sql.exec(
      "CREATE TRIGGER fallo BEFORE INSERT ON incidente_residentes BEGIN SELECT RAISE(ABORT, 'fallo'); END",
    );
    await expect(service.registrar(datos)).rejects.toThrow();
    expect(sql.prepare("SELECT COUNT(*) AS n FROM incidentes").get()).toEqual({
      n: 0,
    });
  });

  it.each([
    { fecha: "2026-02-30" },
    { descripcion: " " },
    { residentesIds: [] },
    { residentesIds: ["A", "A"] },
  ])("rechaza datos inválidos %j", async (cambio) => {
    expect(
      (await validate(Object.assign(new CreateIncidenteDto(), datos, cambio)))
        .length,
    ).toBeGreaterThan(0);
  });
});
