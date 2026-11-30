CREATE TABLE IF NOT EXISTS check_outs (
  id varchar(36) NOT NULL,
  check_in_id varchar(36) NOT NULL,
  fecha_salida datetime(6) NOT NULL,
  observaciones varchar(500) NULL,
  firma_salida varchar(120) NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_check_outs_check_in (check_in_id),
  KEY idx_check_outs_fecha_salida (fecha_salida),
  CONSTRAINT fk_check_outs_check_in FOREIGN KEY (check_in_id) REFERENCES check_ins(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS check_out_elementos (
  id varchar(36) NOT NULL,
  check_out_id varchar(36) NOT NULL,
  nombre varchar(120) NOT NULL,
  estado varchar(60) NOT NULL,
  cantidad int unsigned NOT NULL DEFAULT 1,
  observaciones varchar(500) NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_check_out_elementos_check_out (check_out_id),
  CONSTRAINT fk_check_out_elementos_check_out FOREIGN KEY (check_out_id) REFERENCES check_outs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS check_out_evidencias (
  id varchar(36) NOT NULL,
  check_out_id varchar(36) NOT NULL,
  url varchar(500) NOT NULL,
  nombre_archivo varchar(255) NULL,
  mime_type varchar(100) NULL,
  tamano_bytes int unsigned NULL,
  descripcion varchar(500) NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_check_out_evidencias_check_out (check_out_id),
  CONSTRAINT fk_check_out_evidencias_check_out FOREIGN KEY (check_out_id) REFERENCES check_outs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
