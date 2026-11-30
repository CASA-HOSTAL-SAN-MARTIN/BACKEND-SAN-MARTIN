CREATE TABLE IF NOT EXISTS check_ins (
  id varchar(36) NOT NULL,
  estudiante_id varchar(36) NOT NULL,
  habitacion_id varchar(36) NOT NULL,
  fecha_ingreso datetime(6) NOT NULL,
  observaciones varchar(500) NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_check_ins_estudiante (estudiante_id),
  KEY idx_check_ins_habitacion (habitacion_id),
  KEY idx_check_ins_fecha_ingreso (fecha_ingreso)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventario_elementos (
  id varchar(36) NOT NULL,
  check_in_id varchar(36) NOT NULL,
  nombre varchar(120) NOT NULL,
  estado varchar(60) NOT NULL,
  cantidad int unsigned NOT NULL DEFAULT 1,
  observaciones varchar(500) NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_inventario_elementos_check_in (check_in_id),
  CONSTRAINT fk_inventario_elementos_check_in
    FOREIGN KEY (check_in_id) REFERENCES check_ins (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS check_in_evidencias (
  id varchar(36) NOT NULL,
  check_in_id varchar(36) NOT NULL,
  elemento_id varchar(36) NULL,
  url varchar(500) NOT NULL,
  nombre_archivo varchar(255) NULL,
  mime_type varchar(100) NULL,
  tamano_bytes int unsigned NULL,
  descripcion varchar(500) NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_check_in_evidencias_check_in (check_in_id),
  KEY idx_check_in_evidencias_elemento (elemento_id),
  CONSTRAINT fk_check_in_evidencias_check_in
    FOREIGN KEY (check_in_id) REFERENCES check_ins (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
