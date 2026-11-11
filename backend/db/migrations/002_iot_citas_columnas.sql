-- 002 · Columnas del módulo maqueta IoT en `citas` (spec 019, ADR 0005). Solo expand: ambas son
-- NULL y el enum `estado` no cambia, así que el código actual de citas sigue igual. Idempotente:
-- cada ALTER se ejecuta solo si la columna o el índice aún no existe.

SET @hay := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'citas' AND COLUMN_NAME = 'qr_token');
SET @sql := IF(@hay = 0, 'ALTER TABLE `citas` ADD COLUMN `qr_token` char(43) DEFAULT NULL', 'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

SET @hay := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'citas' AND INDEX_NAME = 'uq_citas_qr_token');
SET @sql := IF(@hay = 0, 'ALTER TABLE `citas` ADD UNIQUE KEY `uq_citas_qr_token` (`qr_token`)', 'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

SET @hay := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'citas' AND COLUMN_NAME = 'etapa_iot');
SET @sql := IF(@hay = 0, 'ALTER TABLE `citas` ADD COLUMN `etapa_iot` enum(''en_sala'',''en_consulta'',''atendida'') DEFAULT NULL', 'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;
