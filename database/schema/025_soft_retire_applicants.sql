SET @migration_sql = IF(
  (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'solicitudes'
      AND COLUMN_NAME = 'motivo_cancelacion'
  ) = 0,
  'ALTER TABLE solicitudes ADD COLUMN motivo_cancelacion varchar(500) NULL',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'solicitudes'
      AND COLUMN_NAME = 'fecha_cancelacion'
  ) = 0,
  'ALTER TABLE solicitudes ADD COLUMN fecha_cancelacion datetime(6) NULL',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'aspirantes'
      AND COLUMN_NAME = 'activo'
  ) = 0,
  'ALTER TABLE aspirantes ADD COLUMN activo boolean NOT NULL DEFAULT true',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'aspirantes'
      AND COLUMN_NAME = 'motivo_baja'
  ) = 0,
  'ALTER TABLE aspirantes ADD COLUMN motivo_baja varchar(500) NULL',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'aspirantes'
      AND COLUMN_NAME = 'fecha_baja'
  ) = 0,
  'ALTER TABLE aspirantes ADD COLUMN fecha_baja datetime(6) NULL',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

CREATE TABLE IF NOT EXISTS historial_auditoria (
  id varchar(36) NOT NULL,
  usuario_id varchar(36) NOT NULL,
  operacion enum('CREAR', 'ACTUALIZAR', 'BAJA') NOT NULL,
  recurso varchar(50) NOT NULL,
  recurso_id varchar(36) NOT NULL,
  fecha datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_auditoria_fecha_id (fecha, id),
  KEY idx_auditoria_usuario_fecha (usuario_id, fecha),
  KEY idx_auditoria_recurso_fecha (recurso, fecha)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE historial_auditoria
  MODIFY COLUMN operacion enum('CREAR', 'ACTUALIZAR', 'BAJA') NOT NULL;
