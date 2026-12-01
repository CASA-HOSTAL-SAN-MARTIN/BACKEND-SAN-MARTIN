CREATE TABLE IF NOT EXISTS reportes_danos (
  id varchar(36) NOT NULL,
  habitacion_id varchar(36) NOT NULL,
  descripcion varchar(255) NOT NULL,
  fecha_reporte datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_reportes_danos_habitacion (habitacion_id),
  KEY idx_reportes_danos_fecha_reporte (fecha_reporte),
  CONSTRAINT fk_reportes_danos_habitacion FOREIGN KEY (habitacion_id)
    REFERENCES habitaciones (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
