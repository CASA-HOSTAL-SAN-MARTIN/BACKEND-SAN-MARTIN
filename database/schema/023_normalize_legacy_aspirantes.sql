DELIMITER //
DROP PROCEDURE IF EXISTS sync_aspirantes_add_column_if_missing//
CREATE PROCEDURE sync_aspirantes_add_column_if_missing(
  IN p_column_name varchar(64),
  IN p_definition text
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'aspirantes'
      AND column_name = p_column_name
  ) THEN
    SET @sync_aspirantes_sql = CONCAT(
      'ALTER TABLE `aspirantes` ADD COLUMN `',
      p_column_name,
      '` ',
      p_definition
    );
    PREPARE sync_aspirantes_statement FROM @sync_aspirantes_sql;
    EXECUTE sync_aspirantes_statement;
    DEALLOCATE PREPARE sync_aspirantes_statement;
  END IF;
END//
DELIMITER ;

CALL sync_aspirantes_add_column_if_missing('nombre_completo', 'text NULL');
CALL sync_aspirantes_add_column_if_missing('num_doc', 'text NULL');
CALL sync_aspirantes_add_column_if_missing('programa', 'text NULL');
CALL sync_aspirantes_add_column_if_missing('promedio', 'double NULL');
CALL sync_aspirantes_add_column_if_missing('edad', 'int NULL');

DROP PROCEDURE sync_aspirantes_add_column_if_missing;

DELIMITER //
DROP PROCEDURE IF EXISTS sync_aspirantes_upgrade_legacy_columns//
CREATE PROCEDURE sync_aspirantes_upgrade_legacy_columns()
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'aspirantes'
      AND column_name = 'nombres'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'aspirantes'
      AND column_name = 'apellidos'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'aspirantes'
      AND column_name = 'numero_documento'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'aspirantes'
      AND column_name = 'fecha_nacimiento'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'aspirantes'
      AND column_name = 'programa_academico'
  ) THEN
    UPDATE aspirantes
    SET nombre_completo = COALESCE(
          NULLIF(TRIM(nombre_completo), ''),
          NULLIF(TRIM(CONCAT_WS(' ', nombres, apellidos)), '')
        ),
        num_doc = COALESCE(NULLIF(TRIM(num_doc), ''), NULLIF(TRIM(numero_documento), '')),
        programa = COALESCE(NULLIF(TRIM(programa), ''), NULLIF(TRIM(programa_academico), '')),
        edad = COALESCE(edad, TIMESTAMPDIFF(YEAR, fecha_nacimiento, CURDATE()));

    ALTER TABLE aspirantes
      MODIFY COLUMN nombre_completo text NOT NULL,
      MODIFY COLUMN num_doc text NOT NULL,
      MODIFY COLUMN programa text NOT NULL,
      MODIFY COLUMN edad int NOT NULL,
      MODIFY COLUMN nombres varchar(100) NULL,
      MODIFY COLUMN apellidos varchar(100) NULL,
      MODIFY COLUMN numero_documento varchar(30) NULL,
      MODIFY COLUMN fecha_nacimiento date NULL,
      MODIFY COLUMN correo varchar(150) NULL,
      MODIFY COLUMN telefono varchar(30) NULL,
      MODIFY COLUMN direccion varchar(200) NULL,
      MODIFY COLUMN universidad varchar(150) NULL,
      MODIFY COLUMN programa_academico varchar(150) NULL,
      MODIFY COLUMN semestre tinyint unsigned NULL,
      MODIFY COLUMN estrato_socioeconomico tinyint unsigned NULL,
      MODIFY COLUMN ingresos_hogar_mensuales decimal(12,2) NULL,
      MODIFY COLUMN personas_a_cargo tinyint unsigned NULL;
  END IF;
END//
DELIMITER ;

CALL sync_aspirantes_upgrade_legacy_columns();

DROP PROCEDURE sync_aspirantes_upgrade_legacy_columns;
