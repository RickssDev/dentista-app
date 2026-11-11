-- 001 · Tablas del módulo maqueta IoT (spec 019, ADR 0005). Solo expand e idempotente:
-- se puede aplicar dos veces sin error. Llaves foráneas sin ON DELETE (RESTRICT): un registro
-- nunca se pierde. Las fechas las escribe el servicio en hora de México (iot.hora.js).

CREATE TABLE IF NOT EXISTS `consultorio` (
  `id_consultorio` int NOT NULL AUTO_INCREMENT,
  `codigo` varchar(5) NOT NULL,
  `nombre` varchar(50) NOT NULL,
  PRIMARY KEY (`id_consultorio`),
  UNIQUE KEY `uq_consultorio_codigo` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `asiento` (
  `id_asiento` int NOT NULL AUTO_INCREMENT,
  `id_consultorio` int NOT NULL,
  `codigo` varchar(5) NOT NULL,
  `habilitado` tinyint(1) NOT NULL DEFAULT '1',
  `ocupado` tinyint(1) NOT NULL DEFAULT '0',
  `actualizado_en` datetime DEFAULT NULL,
  PRIMARY KEY (`id_asiento`),
  UNIQUE KEY `uq_asiento_codigo` (`codigo`),
  KEY `fk_asiento_consultorio` (`id_consultorio`),
  CONSTRAINT `fk_asiento_consultorio` FOREIGN KEY (`id_consultorio`) REFERENCES `consultorio` (`id_consultorio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `ventilador` (
  `id_ventilador` int NOT NULL AUTO_INCREMENT,
  `codigo` varchar(5) NOT NULL,
  `id_asiento` int DEFAULT NULL,
  `encendido` tinyint(1) NOT NULL DEFAULT '0',
  `actualizado_en` datetime DEFAULT NULL,
  PRIMARY KEY (`id_ventilador`),
  UNIQUE KEY `uq_ventilador_codigo` (`codigo`),
  UNIQUE KEY `uq_ventilador_asiento` (`id_asiento`),
  CONSTRAINT `fk_ventilador_asiento` FOREIGN KEY (`id_asiento`) REFERENCES `asiento` (`id_asiento`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `dispositivo` (
  `id_dispositivo` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  `clave_hash` char(64) NOT NULL,
  `id_consultorio` int NOT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  `ultimo_latido` datetime DEFAULT NULL,
  `ultima_secuencia` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id_dispositivo`),
  UNIQUE KEY `uq_dispositivo_clave` (`clave_hash`),
  KEY `fk_dispositivo_consultorio` (`id_consultorio`),
  CONSTRAINT `fk_dispositivo_consultorio` FOREIGN KEY (`id_consultorio`) REFERENCES `consultorio` (`id_consultorio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `comando_iot` (
  `id_comando` int NOT NULL AUTO_INCREMENT,
  `id_dispositivo` int NOT NULL,
  `tipo` enum('ABRIR_PUERTA_1','ABRIR_PUERTA_2') NOT NULL,
  `id_cita` int DEFAULT NULL,
  `creado_en` datetime NOT NULL,
  `vence_en` datetime NOT NULL,
  `ejecutado_en` datetime DEFAULT NULL,
  PRIMARY KEY (`id_comando`),
  KEY `idx_comando_pendientes` (`id_dispositivo`,`ejecutado_en`,`vence_en`),
  KEY `fk_comando_cita` (`id_cita`),
  CONSTRAINT `fk_comando_dispositivo` FOREIGN KEY (`id_dispositivo`) REFERENCES `dispositivo` (`id_dispositivo`),
  CONSTRAINT `fk_comando_cita` FOREIGN KEY (`id_cita`) REFERENCES `citas` (`id_cita`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `registro_entrada` (
  `id_registro_entrada` int NOT NULL AUTO_INCREMENT,
  `id_cita` int DEFAULT NULL,
  `id_usuario` int NOT NULL,
  `resultado` enum('aprobado','rechazado') NOT NULL,
  `motivo` enum('formato_invalido','no_existe','cancelada','ya_usado','otra_fecha','fuera_de_ventana','sala_llena') DEFAULT NULL,
  `fecha_hora` datetime NOT NULL,
  PRIMARY KEY (`id_registro_entrada`),
  KEY `idx_registro_entrada_fecha` (`fecha_hora`),
  KEY `fk_registro_entrada_cita` (`id_cita`),
  KEY `fk_registro_entrada_usuario` (`id_usuario`),
  CONSTRAINT `fk_registro_entrada_cita` FOREIGN KEY (`id_cita`) REFERENCES `citas` (`id_cita`),
  CONSTRAINT `fk_registro_entrada_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `registro_asiento` (
  `id_registro_asiento` int NOT NULL AUTO_INCREMENT,
  `id_asiento` int NOT NULL,
  `estado` enum('ocupado','libre') NOT NULL,
  `fecha_hora` datetime NOT NULL,
  PRIMARY KEY (`id_registro_asiento`),
  KEY `idx_registro_asiento_fecha` (`fecha_hora`),
  KEY `fk_registro_asiento_asiento` (`id_asiento`),
  CONSTRAINT `fk_registro_asiento_asiento` FOREIGN KEY (`id_asiento`) REFERENCES `asiento` (`id_asiento`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `registro_ventilador` (
  `id_registro_ventilador` int NOT NULL AUTO_INCREMENT,
  `id_ventilador` int NOT NULL,
  `estado` enum('encendido','apagado') NOT NULL,
  `fecha_hora` datetime NOT NULL,
  PRIMARY KEY (`id_registro_ventilador`),
  KEY `idx_registro_ventilador_fecha` (`fecha_hora`),
  KEY `fk_registro_ventilador_ventilador` (`id_ventilador`),
  CONSTRAINT `fk_registro_ventilador_ventilador` FOREIGN KEY (`id_ventilador`) REFERENCES `ventilador` (`id_ventilador`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `registro_consultorio` (
  `id_registro_consultorio` int NOT NULL AUTO_INCREMENT,
  `id_consultorio` int NOT NULL,
  `id_cita` int NOT NULL,
  `id_usuario` int NOT NULL,
  `tipo` enum('entrada','salida') NOT NULL,
  `fecha_hora` datetime NOT NULL,
  PRIMARY KEY (`id_registro_consultorio`),
  KEY `idx_registro_consultorio_fecha` (`fecha_hora`),
  KEY `fk_registro_consultorio_consultorio` (`id_consultorio`),
  KEY `fk_registro_consultorio_cita` (`id_cita`),
  KEY `fk_registro_consultorio_usuario` (`id_usuario`),
  CONSTRAINT `fk_registro_consultorio_consultorio` FOREIGN KEY (`id_consultorio`) REFERENCES `consultorio` (`id_consultorio`),
  CONSTRAINT `fk_registro_consultorio_cita` FOREIGN KEY (`id_cita`) REFERENCES `citas` (`id_cita`),
  CONSTRAINT `fk_registro_consultorio_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
