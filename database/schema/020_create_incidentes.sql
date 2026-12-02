CREATE TABLE IF NOT EXISTS incidentes (
  id varchar(36) NOT NULL,
  categoria varchar(40) NOT NULL,
  gravedad varchar(30) NOT NULL,
  fecha date NOT NULL,
  hora time NULL,
  lugar varchar(180) NOT NULL,
  descripcion text NOT NULL,
  sancion text NULL,
  evidencia_nombre varchar(255) NULL,
  evidencia_url varchar(500) NULL,
  reportado_por varchar(100) NULL,
  estado varchar(30) NOT NULL DEFAULT 'registrado',
  fecha_registro datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_incidentes_fecha (fecha),
  KEY idx_incidentes_estado (estado),
  KEY idx_incidentes_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS incidentes_implicados (
  id varchar(36) NOT NULL,
  incidente_id varchar(36) NOT NULL,
  nombre varchar(180) NOT NULL,
  numero_documento varchar(30) NOT NULL,
  rol varchar(30) NOT NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_incidentes_implicados_incidente (incidente_id),
  KEY idx_incidentes_implicados_documento (numero_documento),
  CONSTRAINT fk_incidentes_implicados_incidente
    FOREIGN KEY (incidente_id) REFERENCES incidentes (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS incidentes_historial (
  id varchar(36) NOT NULL,
  incidente_id varchar(36) NOT NULL,
  estado varchar(30) NOT NULL,
  fecha datetime(6) NOT NULL,
  detalle text NOT NULL,
  responsable varchar(100) NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_incidentes_historial_incidente (incidente_id),
  CONSTRAINT fk_incidentes_historial_incidente
    FOREIGN KEY (incidente_id) REFERENCES incidentes (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
