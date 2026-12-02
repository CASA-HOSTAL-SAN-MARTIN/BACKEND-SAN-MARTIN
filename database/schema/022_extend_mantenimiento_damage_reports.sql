ALTER TABLE tickets_mantenimiento
  ADD COLUMN reportado_por_id varchar(36) NULL AFTER estado,
  ADD COLUMN motivo_sin_evidencia text NULL AFTER reportado_por_id,
  ADD COLUMN evidencia_url varchar(500) NULL AFTER motivo_sin_evidencia,
  ADD KEY idx_tickets_mantenimiento_reportado_por (reportado_por_id);
