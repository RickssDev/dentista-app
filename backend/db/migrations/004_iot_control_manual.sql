-- 004 · Control manual de la sala (spec 020, ADR 0005). Solo expand e idempotente:
-- * consultorio.modo: 'automatico' (luces y ventiladores siguen a los asientos) o 'manual'.
-- * asiento.luz_encendida: estado real de la luz que reporta la maqueta.
-- * comando_iot: órdenes MODO y DISPOSITIVO con sus datos.
-- * registro_asiento / registro_ventilador: cambios hechos por el personal, con quién los hizo.
-- Los MODIFY de enum solo añaden valores; las columnas nuevas son NULL o tienen valor por defecto.

-- Ejecuta `@sql` solo si `@hay` es 0
SET @hay := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'consultorio' AND COLUMN_NAME = 'modo');
SET @sql := IF(@hay = 0, 'ALTER TABLE `consultorio` ADD COLUMN `modo` enum(''automatico'',''manual'') NOT NULL DEFAULT ''automatico''', 'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

SET @hay := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'asiento' AND COLUMN_NAME = 'luz_encendida');
SET @sql := IF(@hay = 0, 'ALTER TABLE `asiento` ADD COLUMN `luz_encendida` tinyint(1) NOT NULL DEFAULT ''0''', 'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

-- Órdenes nuevas
ALTER TABLE `comando_iot`
  MODIFY `tipo` enum('ABRIR_PUERTA_1','ABRIR_PUERTA_2','MODO','DISPOSITIVO') NOT NULL;

SET @hay := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'comando_iot' AND COLUMN_NAME = 'modo');
SET @sql := IF(@hay = 0, 'ALTER TABLE `comando_iot` ADD COLUMN `modo` enum(''automatico'',''manual'') DEFAULT NULL, ADD COLUMN `codigo` varchar(5) DEFAULT NULL, ADD COLUMN `encendido` tinyint(1) DEFAULT NULL', 'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

-- Registros de asientos: luz y modo (los de modo no tienen asiento) y quién los hizo
ALTER TABLE `registro_asiento`
  MODIFY `id_asiento` int DEFAULT NULL,
  MODIFY `estado` enum('ocupado','libre','luz_encendida','luz_apagada','modo_manual','modo_automatico') NOT NULL;

SET @hay := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'registro_asiento' AND COLUMN_NAME = 'id_usuario');
SET @sql := IF(@hay = 0, 'ALTER TABLE `registro_asiento` ADD COLUMN `id_usuario` int DEFAULT NULL, ADD KEY `fk_registro_asiento_usuario` (`id_usuario`), ADD CONSTRAINT `fk_registro_asiento_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`)', 'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

SET @hay := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'registro_ventilador' AND COLUMN_NAME = 'id_usuario');
SET @sql := IF(@hay = 0, 'ALTER TABLE `registro_ventilador` ADD COLUMN `id_usuario` int DEFAULT NULL, ADD KEY `fk_registro_ventilador_usuario` (`id_usuario`), ADD CONSTRAINT `fk_registro_ventilador_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`)', 'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;
