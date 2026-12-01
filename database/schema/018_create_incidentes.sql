CREATE TABLE IF NOT EXISTS incidentes (
  id varchar(36) NOT NULL PRIMARY KEY,
  descripcion text NOT NULL,
  fecha date NOT NULL,
  KEY idx_incidentes_fecha (fecha, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS incidente_residentes (
  incidente_id varchar(36) NOT NULL,
  residente_id varchar(36) NOT NULL,
  PRIMARY KEY (incidente_id, residente_id),
  KEY idx_incidente_residente_historial (residente_id, incidente_id),
  CONSTRAINT fk_incidente_residentes_incidente FOREIGN KEY (incidente_id)
    REFERENCES incidentes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
