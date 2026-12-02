DELIMITER //
DROP PROCEDURE IF EXISTS sync_becas_add_column_if_missing//
CREATE PROCEDURE sync_becas_add_column_if_missing(
  IN p_column_name varchar(64),
  IN p_definition text
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'becas'
      AND column_name = p_column_name
  ) THEN
    SET @sync_becas_sql = CONCAT(
      'ALTER TABLE `becas` ADD COLUMN `',
      p_column_name,
      '` ',
      p_definition
    );
    PREPARE sync_becas_statement FROM @sync_becas_sql;
    EXECUTE sync_becas_statement;
    DEALLOCATE PREPARE sync_becas_statement;
  END IF;
END//
DELIMITER ;

CALL sync_becas_add_column_if_missing('residente_id', 'varchar(36) NULL');
CALL sync_becas_add_column_if_missing('entidad_financiadora', 'varchar(150) NULL');
CALL sync_becas_add_column_if_missing('estudiante_nombre', 'varchar(180) NULL');
CALL sync_becas_add_column_if_missing('numero_documento', 'varchar(30) NULL');
CALL sync_becas_add_column_if_missing('estudiante_id', 'varchar(36) NULL');
CALL sync_becas_add_column_if_missing('programa_academico', 'varchar(180) NULL');
CALL sync_becas_add_column_if_missing('universidad', 'varchar(180) NULL');
CALL sync_becas_add_column_if_missing('entidad_otorgante', 'varchar(180) NULL');
CALL sync_becas_add_column_if_missing('porcentaje_cobertura', 'decimal(5,2) NULL');
CALL sync_becas_add_column_if_missing('fecha_inicio', 'date NULL');
CALL sync_becas_add_column_if_missing('fecha_fin', 'date NULL');
CALL sync_becas_add_column_if_missing('observaciones', 'text NULL');
CALL sync_becas_add_column_if_missing('estado', 'varchar(30) NOT NULL DEFAULT ''pendiente''');
CALL sync_becas_add_column_if_missing('registrado_por', 'varchar(150) NULL');
CALL sync_becas_add_column_if_missing('fecha_giro', 'date NULL');
CALL sync_becas_add_column_if_missing('valor_girado', 'decimal(14,2) NULL');
CALL sync_becas_add_column_if_missing('referencia_giro', 'varchar(120) NULL');
CALL sync_becas_add_column_if_missing('banco_entidad_giro', 'varchar(180) NULL');
CALL sync_becas_add_column_if_missing('observaciones_giro', 'text NULL');
CALL sync_becas_add_column_if_missing('fecha_conciliacion', 'date NULL');
CALL sync_becas_add_column_if_missing('referencia_extracto', 'varchar(120) NULL');
CALL sync_becas_add_column_if_missing('valor_conciliado', 'decimal(14,2) NULL');
CALL sync_becas_add_column_if_missing('observaciones_conciliacion', 'text NULL');
CALL sync_becas_add_column_if_missing('conciliado_por', 'varchar(150) NULL');
CALL sync_becas_add_column_if_missing('fecha_registro', 'datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)');

DROP PROCEDURE sync_becas_add_column_if_missing;

ALTER TABLE becas
  MODIFY COLUMN residente_id varchar(36) NULL,
  MODIFY COLUMN entidad_financiadora varchar(150) NULL,
  MODIFY COLUMN estudiante_nombre varchar(180) NULL,
  MODIFY COLUMN numero_documento varchar(30) NULL,
  MODIFY COLUMN entidad_otorgante varchar(180) NULL,
  MODIFY COLUMN tipo_beca varchar(100) NOT NULL,
  MODIFY COLUMN monto_mensual decimal(14,2) NOT NULL,
  MODIFY COLUMN fecha_inicio date NULL;

UPDATE becas
SET entidad_otorgante = entidad_financiadora
WHERE entidad_otorgante IS NULL AND entidad_financiadora IS NOT NULL;

UPDATE becas
SET entidad_financiadora = entidad_otorgante
WHERE entidad_financiadora IS NULL AND entidad_otorgante IS NOT NULL;

UPDATE becas
SET estudiante_id = residente_id
WHERE estudiante_id IS NULL AND residente_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS becas_historial (
  id varchar(36) NOT NULL,
  beca_id varchar(36) NOT NULL,
  tipo varchar(30) NOT NULL,
  fecha datetime(6) NOT NULL,
  detalle text NOT NULL,
  responsable varchar(150) NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_becas_historial_beca (beca_id),
  CONSTRAINT fk_becas_historial_beca
    FOREIGN KEY (beca_id) REFERENCES becas (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
