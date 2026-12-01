SELECT estudiante_id, COUNT(*) AS asignaciones_activas
FROM asignaciones_cama
WHERE fecha_finalizacion IS NULL
GROUP BY estudiante_id
HAVING COUNT(*) > 1;

SELECT residente_id, COUNT(*) AS contratos_activos
FROM contratos
WHERE estado = 'activo'
GROUP BY residente_id
HAVING COUNT(*) > 1;

SELECT metodo_pago, referencia, COUNT(*) AS referencias_repetidas
FROM pagos
WHERE referencia IS NOT NULL
GROUP BY metodo_pago, referencia
HAVING COUNT(*) > 1;

CREATE TABLE IF NOT EXISTS historial_auditoria (
  id varchar(36) NOT NULL,
  usuario_id varchar(36) NOT NULL,
  operacion enum('CREAR', 'ACTUALIZAR') NOT NULL,
  recurso varchar(50) NOT NULL,
  recurso_id varchar(36) NOT NULL,
  fecha datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_auditoria_fecha_id (fecha, id),
  KEY idx_auditoria_usuario_fecha (usuario_id, fecha),
  KEY idx_auditoria_recurso_fecha (recurso, fecha)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @migration_sql = IF(
  (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'asignaciones_cama'
      AND COLUMN_NAME = 'estudiante_activo_id'
  ) = 0,
  'ALTER TABLE asignaciones_cama ADD COLUMN estudiante_activo_id varchar(36) GENERATED ALWAYS AS (CASE WHEN fecha_finalizacion IS NULL THEN estudiante_id ELSE NULL END) STORED',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'asignaciones_cama'
      AND INDEX_NAME = 'uq_asignaciones_estudiante_activa'
  ) = 0,
  'ALTER TABLE asignaciones_cama ADD UNIQUE KEY uq_asignaciones_estudiante_activa (estudiante_activo_id)',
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
      AND TABLE_NAME = 'contratos'
      AND COLUMN_NAME = 'residente_activo_id'
  ) = 0,
  'ALTER TABLE contratos ADD COLUMN residente_activo_id varchar(36) GENERATED ALWAYS AS (CASE WHEN estado = ''activo'' THEN residente_id ELSE NULL END) STORED',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'contratos'
      AND INDEX_NAME = 'uq_contratos_residente_activo'
  ) = 0,
  'ALTER TABLE contratos ADD UNIQUE KEY uq_contratos_residente_activo (residente_activo_id)',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'pagos'
      AND INDEX_NAME = 'uq_pagos_metodo_referencia'
  ) = 0,
  'ALTER TABLE pagos ADD UNIQUE KEY uq_pagos_metodo_referencia (metodo_pago, referencia)',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;
