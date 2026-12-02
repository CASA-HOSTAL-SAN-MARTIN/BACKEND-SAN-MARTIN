ALTER TABLE check_ins
  ADD COLUMN cama_id varchar(36) NULL AFTER habitacion_id,
  ADD COLUMN firma longtext NULL AFTER fecha_ingreso,
  ADD COLUMN creado_por varchar(100) NULL AFTER firma;

ALTER TABLE inventario_elementos
  ADD COLUMN ambiente varchar(120) NULL AFTER check_in_id;
