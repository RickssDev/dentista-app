-- 003 · Datos base de la maqueta (spec 019, pizarrón en maqueta-iot/docs/pizarron.jpg).
-- Idempotente: vuelve a dejar la relación de la maqueta sin duplicar filas.
-- Consultorio C1; asientos A1–A6 (A1–A3 abajo, A4–A6 arriba), todos habilitados por defecto;
-- ventiladores V1–V6, de los que solo V1 (en A1) y V3 (en A3) están instalados.

INSERT INTO `consultorio` (`codigo`, `nombre`) VALUES ('C1', 'Consultorio 1')
  ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`);

SET @c1 := (SELECT `id_consultorio` FROM `consultorio` WHERE `codigo` = 'C1');

INSERT INTO `asiento` (`id_consultorio`, `codigo`) VALUES
  (@c1, 'A1'), (@c1, 'A2'), (@c1, 'A3'), (@c1, 'A4'), (@c1, 'A5'), (@c1, 'A6')
  ON DUPLICATE KEY UPDATE `id_consultorio` = VALUES(`id_consultorio`);

INSERT INTO `ventilador` (`codigo`) VALUES ('V1'), ('V2'), ('V3'), ('V4'), ('V5'), ('V6')
  ON DUPLICATE KEY UPDATE `codigo` = VALUES(`codigo`);

UPDATE `ventilador` v JOIN `asiento` a ON a.`codigo` = 'A1' SET v.`id_asiento` = a.`id_asiento` WHERE v.`codigo` = 'V1';
UPDATE `ventilador` v JOIN `asiento` a ON a.`codigo` = 'A3' SET v.`id_asiento` = a.`id_asiento` WHERE v.`codigo` = 'V3';

-- Si un asiento no tiene botón montado, deshabilítalo (deja de contar en la capacidad de la sala):
-- UPDATE `asiento` SET `habilitado` = 0 WHERE `codigo` IN ('A5', 'A6');
