CREATE TABLE IF NOT EXISTS mantenimiento_reportes (
  id varchar(36) NOT NULL,
  reporte_dano_id varchar(36) NOT NULL,
  descripcion varchar(255) NULL,
  ubicacion varchar(120) NULL,
  estado enum('pendiente', 'en_proceso', 'solucionado') NOT NULL DEFAULT 'pendiente',
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_mantenimiento_reporte_dano (reporte_dano_id),
  KEY idx_mantenimiento_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mantenimiento_historial_estados (
  id varchar(36) NOT NULL,
  reporte_id varchar(36) NOT NULL,
  estado_anterior enum('pendiente', 'en_proceso', 'solucionado') NULL,
  estado_nuevo enum('pendiente', 'en_proceso', 'solucionado') NOT NULL,
  observacion varchar(500) NULL,
  actualizado_por varchar(36) NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_mantenimiento_historial_reporte (reporte_id),
  CONSTRAINT fk_mantenimiento_historial_reporte
    FOREIGN KEY (reporte_id) REFERENCES mantenimiento_reportes(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
