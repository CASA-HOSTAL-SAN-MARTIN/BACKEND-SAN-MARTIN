ALTER TABLE aspirantes
  ADD COLUMN usuario_id varchar(36) NULL,
  ADD UNIQUE KEY uq_aspirantes_usuario_id (usuario_id),
  ADD CONSTRAINT fk_aspirantes_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL;
