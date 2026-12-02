-- ============================================================================
-- ISFT 189 — Sistema Integral de Gestión Académica
-- Archivo 04: Carga académica de alumnos (2025-2026)
-- Motor: PostgreSQL 16+
-- Esquema: instituto
--
-- Ejecutar DESPUÉS de 01_ddl.sql, 02_dml.sql y 03_trigger_procedure_log.sql.
--
-- Backup previo a esta carga:
--   backups/isft189_20261202_150026.dump
--
-- Criterios de carga:
--   * 1° año (materias 1-8) aprobado para Marcos y Nahuel.
--     Se combinaron finales (con nota) y promociones (sin final).
--   * 2° año 2026:
--       Marcos: promocionó 9, 10, 12 y 14; aprobó 13 por final (julio 2026);
--               va a final en 11, 15, 16 y 17.
--       Nahuel: promocionó 9, 11 y 12; aprobó 13 por final (julio 2026);
--               va a final en 10, 14, 15, 16 y 17.
--   * El resto de los alumnos recibe estados y notas verosímiles para que
--     las consultas Q1-Q8 tengan datos variados.
--
-- El script es idempotente: usa ON CONFLICT y sólo cierra el acta 4 si sigue
-- abierta. Se puede volver a ejecutar sin duplicar filas.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 0) Ajustes sobre filas existentes del seed
-- ----------------------------------------------------------------------------

-- Nahuel rindió final de 4 y 6: la cursada debe ser REGULAR, no PROMOCIONADO.
UPDATE instituto.inscripcion_cursada
   SET condicion = 'REGULAR'
 WHERE alumno_id = 2
   AND materia_id IN (4, 6)
   AND ciclo_lectivo_id = 1;

-- Matías regularizó Programación I (puede cursar 2° año, debe el final).
UPDATE instituto.inscripcion_cursada
   SET condicion = 'REGULAR'
 WHERE alumno_id = 3
   AND materia_id = 6
   AND ciclo_lectivo_id = 1;

-- Matías promocionó Administración de las Organizaciones.
UPDATE instituto.inscripcion_cursada
   SET condicion = 'PROMOCIONADO'
 WHERE alumno_id = 3
   AND materia_id = 4
   AND ciclo_lectivo_id = 1;

-- Marcos promocionó Análisis de Sistemas.
UPDATE instituto.inscripcion_cursada
   SET condicion = 'PROMOCIONADO'
 WHERE alumno_id = 1
   AND materia_id = 12
   AND ciclo_lectivo_id = 2;

-- Marcos y Nahuel regularizaron POO y Base de Datos.
UPDATE instituto.inscripcion_cursada
   SET condicion = 'REGULAR'
 WHERE alumno_id IN (1, 2)
   AND materia_id IN (13, 16)
   AND ciclo_lectivo_id = 2;

-- ----------------------------------------------------------------------------
-- 1) Cursadas 2025 (1° año, materias 1-8)
--    Marcos y Nahuel: año completo aprobado.
--    Matías: año completo regularizado/promocionado.
--    Sofía y Mateo (carrera 2): avance parcial de 1° año.
-- ----------------------------------------------------------------------------
INSERT INTO instituto.inscripcion_cursada
    (materia_id, alumno_id, ciclo_lectivo_id, fecha, condicion, fuera_de_termino)
SELECT v.materia_id, a.id, v.ciclo, v.fecha::date,
       v.condicion::instituto.condicion_cursada, v.fuera
FROM (VALUES
    -- Marcos (1001): finales 1, 2, 7; promociones 3, 5, 8
    (1001, 1, 1, '2025-03-01', 'REGULAR',      FALSE),
    (1001, 2, 1, '2025-03-01', 'REGULAR',      FALSE),
    (1001, 3, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1001, 5, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1001, 7, 1, '2025-03-01', 'REGULAR',      FALSE),
    (1001, 8, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    -- Nahuel (1002): finales 1, 3, 7; promociones 2, 5, 8
    (1002, 1, 1, '2025-03-01', 'REGULAR',      FALSE),
    (1002, 2, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1002, 3, 1, '2025-03-01', 'REGULAR',      FALSE),
    (1002, 5, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1002, 7, 1, '2025-03-01', 'REGULAR',      FALSE),
    (1002, 8, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    -- Matías (1003): final 2; promociones 1, 3, 5, 7, 8
    (1003, 1, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1003, 2, 1, '2025-03-01', 'REGULAR',      FALSE),
    (1003, 3, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1003, 5, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1003, 7, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1003, 8, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    -- Sofía (1004, carrera 2): finales 26, 27, 31; promociones 25, 28, 29, 30, 32
    (1004, 25, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1004, 28, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1004, 29, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1004, 30, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1004, 31, 1, '2025-03-01', 'REGULAR',      FALSE),
    (1004, 32, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    -- Mateo (1005, carrera 2): promociones 25, 32; regular 28
    (1005, 25, 1, '2025-03-01', 'PROMOCIONADO', FALSE),
    (1005, 28, 1, '2025-03-01', 'REGULAR',      FALSE),
    (1005, 32, 1, '2025-03-01', 'PROMOCIONADO', FALSE)
) AS v(legajo, materia_id, ciclo, fecha, condicion, fuera)
JOIN instituto.alumno a ON a.legajo = v.legajo
ON CONFLICT (alumno_id, materia_id, ciclo_lectivo_id)
DO UPDATE SET
    fecha            = EXCLUDED.fecha,
    condicion        = EXCLUDED.condicion,
    fuera_de_termino = EXCLUDED.fuera_de_termino;

-- ----------------------------------------------------------------------------
-- 2) Cursadas 2026 (2° año)
--    Marcos y Nahuel: materias 9-17.
--    Matías, Sofía, Mateo y Camila: estados variados.
-- ----------------------------------------------------------------------------
INSERT INTO instituto.inscripcion_cursada
    (materia_id, alumno_id, ciclo_lectivo_id, fecha, condicion, fuera_de_termino)
SELECT v.materia_id, a.id, v.ciclo, v.fecha::date,
       v.condicion::instituto.condicion_cursada, v.fuera
FROM (VALUES
    -- Marcos (1001)
    (1001, 9,  2, '2026-03-01', 'PROMOCIONADO', FALSE),
    (1001, 10, 2, '2026-03-01', 'PROMOCIONADO', FALSE),
    (1001, 11, 2, '2026-03-01', 'REGULAR',      FALSE),
    (1001, 14, 2, '2026-03-01', 'PROMOCIONADO', FALSE),
    (1001, 15, 2, '2026-03-01', 'REGULAR',      FALSE),
    (1001, 17, 2, '2026-03-01', 'REGULAR',      FALSE),
    -- Nahuel (1002)
    (1002, 9,  2, '2026-03-01', 'PROMOCIONADO', FALSE),
    (1002, 10, 2, '2026-03-01', 'REGULAR',      FALSE),
    (1002, 11, 2, '2026-03-01', 'PROMOCIONADO', FALSE),
    (1002, 12, 2, '2026-03-01', 'PROMOCIONADO', FALSE),
    (1002, 14, 2, '2026-03-01', 'REGULAR',      FALSE),
    (1002, 15, 2, '2026-03-01', 'REGULAR',      FALSE),
    (1002, 17, 2, '2026-03-01', 'REGULAR',      FALSE),
    -- Matías (1003): 2° año en curso
    (1003, 12, 2, '2026-03-01', 'CURSANDO',     FALSE),
    (1003, 13, 2, '2026-03-01', 'CURSANDO',     FALSE),
    (1003, 16, 2, '2026-03-01', 'CURSANDO',     FALSE),
    -- Sofía (1004, carrera 2)
    (1004, 33, 2, '2026-03-01', 'PROMOCIONADO', FALSE),
    (1004, 34, 2, '2026-03-01', 'CURSANDO',     FALSE),
    (1004, 35, 2, '2026-03-01', 'REGULAR',      FALSE),
    (1004, 38, 2, '2026-03-01', 'PROMOCIONADO', FALSE),
    (1004, 39, 2, '2026-03-01', 'CURSANDO',     FALSE),
    (1004, 40, 2, '2026-03-01', 'CURSANDO',     FALSE),
    -- Mateo (1005, carrera 2)
    (1005, 26, 2, '2026-03-01', 'CURSANDO',     FALSE),
    (1005, 29, 2, '2026-03-01', 'CURSANDO',     FALSE),
    (1005, 30, 2, '2026-03-01', 'CURSANDO',     FALSE),
    (1005, 36, 2, '2026-03-01', 'CURSANDO',     FALSE),
    (1005, 37, 2, '2026-03-01', 'CURSANDO',     FALSE),
    -- Camila (1006): 1° año en curso (se inscribió en 2026)
    (1006, 1,  2, '2026-03-01', 'CURSANDO',     FALSE),
    (1006, 2,  2, '2026-03-01', 'CURSANDO',     FALSE),
    (1006, 3,  2, '2026-03-01', 'PROMOCIONADO', FALSE),
    (1006, 4,  2, '2026-03-01', 'CURSANDO',     FALSE),
    (1006, 5,  2, '2026-03-01', 'PROMOCIONADO', FALSE),
    (1006, 7,  2, '2026-03-01', 'CURSANDO',     FALSE),
    (1006, 8,  2, '2026-03-01', 'CURSANDO',     FALSE)
) AS v(legajo, materia_id, ciclo, fecha, condicion, fuera)
JOIN instituto.alumno a ON a.legajo = v.legajo
ON CONFLICT (alumno_id, materia_id, ciclo_lectivo_id)
DO UPDATE SET
    fecha            = EXCLUDED.fecha,
    condicion        = EXCLUDED.condicion,
    fuera_de_termino = EXCLUDED.fuera_de_termino;

-- ----------------------------------------------------------------------------
-- 3) Calificaciones parciales (parciales y TP)
-- ----------------------------------------------------------------------------
INSERT INTO instituto.calificacion_parcial
    (inscripcion_cursada_id, instancia, numero_instancia, nota, fecha_carga)
SELECT ic.id, v.instancia::instituto.instancia_evaluacion, v.numero, v.nota, v.fecha::date
FROM (VALUES
    -- 1° año 2025
    (1001, 1,  1, 'PARCIAL',          1, 7.50, '2025-05-15'),
    (1001, 2,  1, 'PARCIAL',          1, 6.00, '2025-05-15'),
    (1001, 3,  1, 'PARCIAL',          1, 8.00, '2025-05-15'),
    (1001, 3,  1, 'TRABAJO_PRACTICO', 1, 9.00, '2025-05-20'),
    (1001, 5,  1, 'PARCIAL',          1, 7.50, '2025-05-15'),
    (1001, 5,  1, 'TRABAJO_PRACTICO', 1, 8.00, '2025-05-20'),
    (1001, 7,  1, 'PARCIAL',          1, 8.50, '2025-05-15'),
    (1001, 8,  1, 'PARCIAL',          1, 9.00, '2025-05-15'),
    (1001, 8,  1, 'TRABAJO_PRACTICO', 1, 9.00, '2025-05-20'),

    (1002, 1,  1, 'PARCIAL',          1, 8.00, '2025-05-15'),
    (1002, 2,  1, 'PARCIAL',          1, 8.50, '2025-05-15'),
    (1002, 2,  1, 'TRABAJO_PRACTICO', 1, 9.00, '2025-05-20'),
    (1002, 3,  1, 'PARCIAL',          1, 7.00, '2025-05-15'),
    (1002, 5,  1, 'PARCIAL',          1, 8.00, '2025-05-15'),
    (1002, 5,  1, 'TRABAJO_PRACTICO', 1, 9.50, '2025-05-20'),
    (1002, 7,  1, 'PARCIAL',          1, 6.50, '2025-05-15'),
    (1002, 8,  1, 'PARCIAL',          1, 10.00, '2025-05-15'),
    (1002, 8,  1, 'TRABAJO_PRACTICO', 1, 9.00, '2025-05-20'),

    (1003, 1,  1, 'PARCIAL',          1, 7.00, '2025-05-15'),
    (1003, 2,  1, 'PARCIAL',          1, 6.00, '2025-05-15'),
    (1003, 3,  1, 'PARCIAL',          1, 8.00, '2025-05-15'),
    (1003, 4,  1, 'PARCIAL',          1, 7.50, '2025-05-15'),
    (1003, 4,  1, 'TRABAJO_PRACTICO', 1, 8.00, '2025-05-20'),
    (1003, 5,  1, 'PARCIAL',          1, 6.50, '2025-05-15'),
    (1003, 7,  1, 'PARCIAL',          1, 9.00, '2025-05-15'),
    (1003, 8,  1, 'PARCIAL',          1, 8.00, '2025-05-15'),

    (1004, 25, 1, 'PARCIAL',          1, 7.50, '2025-05-15'),
    (1004, 28, 1, 'PARCIAL',          1, 8.00, '2025-05-15'),
    (1004, 29, 1, 'PARCIAL',          1, 9.00, '2025-05-15'),
    (1004, 30, 1, 'PARCIAL',          1, 7.00, '2025-05-15'),
    (1004, 31, 1, 'PARCIAL',          1, 7.00, '2025-05-15'),
    (1004, 32, 1, 'PARCIAL',          1, 8.50, '2025-05-15'),

    (1005, 25, 1, 'PARCIAL',          1, 6.00, '2025-05-15'),
    (1005, 25, 1, 'TRABAJO_PRACTICO', 1, 7.00, '2025-05-20'),
    (1005, 28, 1, 'PARCIAL',          1, 5.50, '2025-05-15'),
    (1005, 32, 1, 'PARCIAL',          1, 7.00, '2025-05-15'),

    -- 2° año 2026 — Marcos
    (1001, 9,  2, 'PARCIAL',          1, 8.50, '2026-05-10'),
    (1001, 9,  2, 'TRABAJO_PRACTICO', 1, 9.00, '2026-05-20'),
    (1001, 10, 2, 'PARCIAL',          1, 7.00, '2026-05-10'),
    (1001, 10, 2, 'TRABAJO_PRACTICO', 1, 8.00, '2026-05-20'),
    (1001, 11, 2, 'PARCIAL',          1, 7.50, '2026-05-10'),
    (1001, 12, 2, 'PARCIAL',          1, 9.00, '2026-05-10'),
    (1001, 12, 2, 'TRABAJO_PRACTICO', 1, 8.50, '2026-05-20'),
    (1001, 13, 2, 'PARCIAL',          1, 8.00, '2026-05-10'),
    (1001, 13, 2, 'TRABAJO_PRACTICO', 1, 8.50, '2026-05-20'),
    (1001, 14, 2, 'PARCIAL',          1, 8.00, '2026-05-10'),
    (1001, 14, 2, 'TRABAJO_PRACTICO', 1, 9.50, '2026-05-20'),
    (1001, 15, 2, 'PARCIAL',          1, 7.50, '2026-05-10'),
    (1001, 16, 2, 'PARCIAL',          1, 7.50, '2026-05-15'),
    (1001, 16, 2, 'TRABAJO_PRACTICO', 1, 8.00, '2026-05-20'),
    (1001, 17, 2, 'PARCIAL',          1, 8.00, '2026-05-10'),

    -- 2° año 2026 — Nahuel
    (1002, 9,  2, 'PARCIAL',          1, 9.00, '2026-05-10'),
    (1002, 9,  2, 'TRABAJO_PRACTICO', 1, 9.50, '2026-05-20'),
    (1002, 10, 2, 'PARCIAL',          1, 8.00, '2026-05-10'),
    (1002, 11, 2, 'PARCIAL',          1, 8.50, '2026-05-10'),
    (1002, 11, 2, 'TRABAJO_PRACTICO', 1, 9.00, '2026-05-20'),
    (1002, 12, 2, 'PARCIAL',          1, 8.00, '2026-05-10'),
    (1002, 12, 2, 'TRABAJO_PRACTICO', 1, 9.00, '2026-05-20'),
    (1002, 13, 2, 'PARCIAL',          1, 9.00, '2026-05-10'),
    (1002, 13, 2, 'TRABAJO_PRACTICO', 1, 9.50, '2026-05-20'),
    (1002, 14, 2, 'PARCIAL',          1, 8.50, '2026-05-10'),
    (1002, 15, 2, 'PARCIAL',          1, 8.00, '2026-05-10'),
    (1002, 16, 2, 'PARCIAL',          1, 9.50, '2026-05-15'),
    (1002, 16, 2, 'TRABAJO_PRACTICO', 1, 10.00, '2026-05-20'),
    (1002, 17, 2, 'PARCIAL',          1, 8.50, '2026-05-10'),

    -- 2° año 2026 — Matías
    (1003, 12, 2, 'PARCIAL',          1, 7.00, '2026-05-10'),
    (1003, 13, 2, 'PARCIAL',          1, 6.50, '2026-05-10'),
    (1003, 13, 2, 'TRABAJO_PRACTICO', 1, 7.00, '2026-05-20'),
    (1003, 16, 2, 'PARCIAL',          1, 6.00, '2026-05-15'),

    -- 2° año 2026 — Sofía (carrera 2)
    (1004, 33, 2, 'PARCIAL',          1, 8.00, '2026-05-10'),
    (1004, 34, 2, 'PARCIAL',          1, 7.50, '2026-05-10'),
    (1004, 35, 2, 'PARCIAL',          1, 7.00, '2026-05-10'),
    (1004, 36, 2, 'PARCIAL',          1, 8.50, '2026-05-15'),
    (1004, 37, 2, 'PARCIAL',          1, 9.00, '2026-05-10'),
    (1004, 37, 2, 'TRABAJO_PRACTICO', 1, 9.50, '2026-05-20'),
    (1004, 38, 2, 'PARCIAL',          1, 8.50, '2026-05-10'),
    (1004, 39, 2, 'PARCIAL',          1, 7.00, '2026-05-10'),
    (1004, 40, 2, 'PARCIAL',          1, 8.00, '2026-05-10'),

    -- 2° año 2026 — Mateo (carrera 2)
    (1005, 26, 2, 'PARCIAL',          1, 6.00, '2026-05-10'),
    (1005, 27, 2, 'PARCIAL',          1, 5.00, '2026-05-10'),
    (1005, 29, 2, 'PARCIAL',          1, 6.50, '2026-05-10'),
    (1005, 30, 2, 'PARCIAL',          1, 7.00, '2026-05-10'),
    (1005, 36, 2, 'PARCIAL',          1, 6.00, '2026-05-10'),
    (1005, 36, 2, 'TRABAJO_PRACTICO', 1, 6.50, '2026-05-20'),
    (1005, 37, 2, 'PARCIAL',          1, 7.00, '2026-05-10'),

    -- 1° año 2026 — Camila
    (1006, 1,  2, 'PARCIAL',          1, 7.00, '2026-05-10'),
    (1006, 2,  2, 'PARCIAL',          1, 6.50, '2026-05-10'),
    (1006, 3,  2, 'PARCIAL',          1, 8.50, '2026-05-10'),
    (1006, 3,  2, 'TRABAJO_PRACTICO', 1, 9.00, '2026-05-20'),
    (1006, 4,  2, 'PARCIAL',          1, 7.50, '2026-05-10'),
    (1006, 5,  2, 'PARCIAL',          1, 9.00, '2026-05-10'),
    (1006, 5,  2, 'TRABAJO_PRACTICO', 1, 9.50, '2026-05-20'),
    (1006, 6,  2, 'PARCIAL',          1, 8.00, '2026-05-10'),
    (1006, 6,  2, 'TRABAJO_PRACTICO', 1, 8.50, '2026-05-20'),
    (1006, 7,  2, 'PARCIAL',          1, 7.00, '2026-05-10'),
    (1006, 8,  2, 'PARCIAL',          1, 8.00, '2026-05-10')
) AS v(legajo, materia_id, ciclo, instancia, numero, nota, fecha)
JOIN instituto.alumno a ON a.legajo = v.legajo
JOIN instituto.inscripcion_cursada ic
  ON ic.alumno_id = a.id
 AND ic.materia_id = v.materia_id
 AND ic.ciclo_lectivo_id = v.ciclo
ON CONFLICT (inscripcion_cursada_id, instancia, numero_instancia)
DO UPDATE SET
    nota        = EXCLUDED.nota,
    fecha_carga = EXCLUDED.fecha_carga;

-- ----------------------------------------------------------------------------
-- 4) Asistencias 2026 (para Q4 de porcentaje de asistencia)
-- ----------------------------------------------------------------------------
INSERT INTO instituto.asistencia (inscripcion_cursada_id, fecha_clase, presente)
SELECT ic.id, v.fecha::date, v.presente
FROM (VALUES
    -- Marcos POO (4 de 5)
    (1001, 13, 2, '2026-04-06', TRUE),
    (1001, 13, 2, '2026-04-13', TRUE),
    (1001, 13, 2, '2026-04-20', FALSE),
    (1001, 13, 2, '2026-04-27', TRUE),
    (1001, 13, 2, '2026-05-04', TRUE),
    -- Nahuel POO (5 de 5)
    (1002, 13, 2, '2026-04-06', TRUE),
    (1002, 13, 2, '2026-04-13', TRUE),
    (1002, 13, 2, '2026-04-20', TRUE),
    (1002, 13, 2, '2026-04-27', TRUE),
    (1002, 13, 2, '2026-05-04', TRUE),
    -- Matías POO (3 de 5)
    (1003, 13, 2, '2026-04-06', TRUE),
    (1003, 13, 2, '2026-04-13', FALSE),
    (1003, 13, 2, '2026-04-20', TRUE),
    (1003, 13, 2, '2026-04-27', FALSE),
    (1003, 13, 2, '2026-05-04', TRUE),
    -- Camila Álgebra (4 de 5)
    (1006, 1,  2, '2026-04-06', TRUE),
    (1006, 1,  2, '2026-04-13', TRUE),
    (1006, 1,  2, '2026-04-20', FALSE),
    (1006, 1,  2, '2026-04-27', TRUE),
    (1006, 1,  2, '2026-05-04', TRUE),
    -- Camila Análisis Matemático I (3 de 5)
    (1006, 2,  2, '2026-04-06', TRUE),
    (1006, 2,  2, '2026-04-13', FALSE),
    (1006, 2,  2, '2026-04-20', TRUE),
    (1006, 2,  2, '2026-04-27', FALSE),
    (1006, 2,  2, '2026-05-04', TRUE),
    -- Camila Programación I (5 de 5)
    (1006, 6,  2, '2026-04-06', TRUE),
    (1006, 6,  2, '2026-04-13', TRUE),
    (1006, 6,  2, '2026-04-20', TRUE),
    (1006, 6,  2, '2026-04-27', TRUE),
    (1006, 6,  2, '2026-05-04', TRUE),
    -- Sofía Programación (3 de 4)
    (1004, 36, 2, '2026-04-06', TRUE),
    (1004, 36, 2, '2026-04-13', TRUE),
    (1004, 36, 2, '2026-04-20', FALSE),
    (1004, 36, 2, '2026-04-27', TRUE),
    -- Sofía Diseño Web (4 de 4)
    (1004, 37, 2, '2026-04-06', TRUE),
    (1004, 37, 2, '2026-04-13', TRUE),
    (1004, 37, 2, '2026-04-20', TRUE),
    (1004, 37, 2, '2026-04-27', TRUE),
    -- Mateo Introducción a la programación (2 de 4)
    (1005, 27, 2, '2026-04-06', TRUE),
    (1005, 27, 2, '2026-04-13', FALSE),
    (1005, 27, 2, '2026-04-20', TRUE),
    (1005, 27, 2, '2026-04-27', FALSE)
) AS v(legajo, materia_id, ciclo, fecha, presente)
JOIN instituto.alumno a ON a.legajo = v.legajo
JOIN instituto.inscripcion_cursada ic
  ON ic.alumno_id = a.id
 AND ic.materia_id = v.materia_id
 AND ic.ciclo_lectivo_id = v.ciclo
ON CONFLICT (inscripcion_cursada_id, fecha_clase)
DO UPDATE SET presente = EXCLUDED.presente;

-- ----------------------------------------------------------------------------
-- 5) Mesas de examen
--    IDs 5-8: finales de 1° año (diciembre 2025, ya cerrados).
--    IDs 9-14: finales de 2° año (diciembre 2026, abiertos).
-- ----------------------------------------------------------------------------
INSERT INTO instituto.mesa_examen
    (id, materia_id, ciclo_lectivo_id, fecha, hora, docente_titular_id, docente_observador_id)
VALUES
    (5,  1,  1, '2025-12-15', '18:30', 2, 4),  -- Álgebra
    (6,  2,  1, '2025-12-16', '18:30', 1, 3),  -- Análisis Matemático I
    (7,  3,  1, '2025-12-17', '18:30', 2, 3),  -- Inglés Técnico I
    (8,  7,  1, '2025-12-18', '18:30', 4, 1),  -- Sistemas de Computación
    (9,  11, 2, '2026-12-11', '18:30', 2, 4),  -- Inglés Técnico II
    (10, 15, 2, '2026-12-12', '18:30', 1, 3),  -- Sistemas Operativos
    (11, 16, 2, '2026-12-15', '18:30', 3, 4),  -- Base de Datos
    (12, 17, 2, '2026-12-16', '18:30', 2, 3),  -- EDI II
    (13, 10, 2, '2026-12-17', '18:30', 1, 4),  -- Análisis Matemático II
    (14, 14, 2, '2026-12-18', '18:30', 2, 4)   -- Seminario de Programación
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6) Actas de examen (505-514)
-- ----------------------------------------------------------------------------
INSERT INTO instituto.acta_examen (id, mesa_examen_id, numero, estado, fecha_cierre)
VALUES
    (5,  5,  505, 'CERRADA', TIMESTAMPTZ '2025-12-15 22:00:00-03'),
    (6,  6,  506, 'CERRADA', TIMESTAMPTZ '2025-12-16 22:00:00-03'),
    (7,  7,  507, 'CERRADA', TIMESTAMPTZ '2025-12-17 22:00:00-03'),
    (8,  8,  508, 'CERRADA', TIMESTAMPTZ '2025-12-18 22:00:00-03'),
    (9,  9,  509, 'ABIERTA', NULL),
    (10, 10, 510, 'ABIERTA', NULL),
    (11, 11, 511, 'ABIERTA', NULL),
    (12, 12, 512, 'ABIERTA', NULL),
    (13, 13, 513, 'ABIERTA', NULL),
    (14, 14, 514, 'ABIERTA', NULL)
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 7) Inscripciones a examen
--    1° año: finales rendidos y aprobados.
--    2° año: finales pendientes (nota_final NULL) para diciembre 2026.
-- ----------------------------------------------------------------------------
INSERT INTO instituto.inscripcion_examen
    (mesa_examen_id, alumno_id, acta_examen_id, fecha, fuera_de_termino, nota_final, estado)
SELECT v.mesa_id, a.id, act.id, v.fecha::date, FALSE, v.nota, 'INSCRIPTO'
FROM (VALUES
    -- Diciembre 2025 — aprobados
    (5,  1001, 505, '2025-11-25', 7.50),  -- Marcos Álgebra
    (5,  1002, 505, '2025-11-25', 8.00),  -- Nahuel Álgebra
    (6,  1001, 506, '2025-11-26', 6.00),  -- Marcos Análisis Matemático I
    (6,  1003, 506, '2025-11-26', 6.00),  -- Matías Análisis Matemático I
    (7,  1002, 507, '2025-11-27', 7.00),  -- Nahuel Inglés Técnico I
    (8,  1001, 508, '2025-11-28', 8.50),  -- Marcos Sistemas de Computación
    (8,  1002, 508, '2025-11-28', 6.50),  -- Nahuel Sistemas de Computación

    -- Diciembre 2026 — pendientes
    (9,  1001, 509, '2026-11-20', NULL),  -- Marcos Inglés Técnico II
    (10, 1001, 510, '2026-11-20', NULL),  -- Marcos Sistemas Operativos
    (10, 1002, 510, '2026-11-20', NULL),  -- Nahuel Sistemas Operativos
    (11, 1001, 511, '2026-11-20', NULL),  -- Marcos Base de Datos
    (11, 1002, 511, '2026-11-20', NULL),  -- Nahuel Base de Datos
    (12, 1001, 512, '2026-11-20', NULL),  -- Marcos EDI II
    (12, 1002, 512, '2026-11-20', NULL),  -- Nahuel EDI II
    (13, 1002, 513, '2026-11-20', NULL),  -- Nahuel Análisis Matemático II
    (14, 1002, 514, '2026-11-20', NULL)   -- Nahuel Seminario de Programación
) AS v(mesa_id, legajo, acta_numero, fecha, nota)
JOIN instituto.alumno a ON a.legajo = v.legajo
JOIN instituto.acta_examen act ON act.numero = v.acta_numero
ON CONFLICT (alumno_id, mesa_examen_id)
DO UPDATE SET
    acta_examen_id = EXCLUDED.acta_examen_id,
    fecha          = EXCLUDED.fecha,
    nota_final     = EXCLUDED.nota_final,
    estado         = EXCLUDED.estado;

-- ----------------------------------------------------------------------------
-- 8) POO (materia 13): final de julio 2026 ya rendido y aprobado.
--    El UPDATE dispara trg_log_nota_final (auditoría de la nota).
--    Luego se cierra el acta 4 con el procedure (idempotente).
-- ----------------------------------------------------------------------------
UPDATE instituto.inscripcion_examen
   SET nota_final = CASE id WHEN 6 THEN 8.00 WHEN 7 THEN 9.00 END
 WHERE id IN (6, 7)
   AND nota_final IS NULL;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM instituto.acta_examen WHERE id = 4 AND estado = 'ABIERTA') THEN
        CALL instituto.sp_cerrar_acta(4);
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 9) Sincronización de secuencias
-- ----------------------------------------------------------------------------
SELECT setval('instituto.mesa_examen_id_seq',
              (SELECT max(id) FROM instituto.mesa_examen));
SELECT setval('instituto.acta_examen_id_seq',
              (SELECT max(id) FROM instituto.acta_examen));
SELECT setval('instituto.inscripcion_cursada_id_seq',
              (SELECT max(id) FROM instituto.inscripcion_cursada));
SELECT setval('instituto.calificacion_parcial_id_seq',
              (SELECT max(id) FROM instituto.calificacion_parcial));
SELECT setval('instituto.asistencia_id_seq',
              (SELECT max(id) FROM instituto.asistencia));
SELECT setval('instituto.inscripcion_examen_id_seq',
              (SELECT max(id) FROM instituto.inscripcion_examen));

COMMIT;

-- ============================================================================
-- Verificación rápida posterior a la carga
-- ============================================================================
SELECT 'cursadas' AS tabla, count(*) FROM instituto.inscripcion_cursada
UNION ALL SELECT 'parciales', count(*) FROM instituto.calificacion_parcial
UNION ALL SELECT 'asistencias', count(*) FROM instituto.asistencia
UNION ALL SELECT 'mesas', count(*) FROM instituto.mesa_examen
UNION ALL SELECT 'actas', count(*) FROM instituto.acta_examen
UNION ALL SELECT 'examenes', count(*) FROM instituto.inscripcion_examen
UNION ALL SELECT 'log_eventos', count(*) FROM instituto.log_eventos;
