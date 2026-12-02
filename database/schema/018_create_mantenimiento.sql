CREATE TABLE IF NOT EXISTS tickets_mantenimiento (
  id varchar(36) NOT NULL,
  ubicacion varchar(180) NOT NULL,
  descripcion text NOT NULL,
  prioridad varchar(40) NOT NULL,
  estado varchar(30) NOT NULL DEFAULT 'pendiente',
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_tickets_mantenimiento_estado (estado),
  KEY idx_tickets_mantenimiento_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
