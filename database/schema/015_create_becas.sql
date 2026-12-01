CREATE TABLE IF NOT EXISTS becas (
  id varchar(36) NOT NULL,
  residente_id varchar(36) NOT NULL,
  tipo_beca varchar(100) NOT NULL,
  monto_mensual decimal(12, 2) NOT NULL,
  entidad_financiadora varchar(150) NOT NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_becas_residente (residente_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
