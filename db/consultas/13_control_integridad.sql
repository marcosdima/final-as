-- ============================================================================
-- Q13 · Control de integridad de los datos
-- ----------------------------------------------------------------------------
-- Ejecuta ocho verificaciones de coherencia; todas deben devolver 0 hallazgos.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/13_control_integridad.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT 'Actas ABIERTA con fecha_cierre' AS control, COUNT(*) AS hallazgos
FROM instituto.acta_examen
WHERE estado = 'ABIERTA' AND fecha_cierre IS NOT NULL
UNION ALL
SELECT 'Actas CERRADA sin fecha_cierre', COUNT(*)
FROM instituto.acta_examen
WHERE estado = 'CERRADA' AND fecha_cierre IS NULL
UNION ALL
SELECT 'Exámenes en acta de otra mesa', COUNT(*)
FROM instituto.inscripcion_examen ie
JOIN instituto.acta_examen act ON act.id = ie.acta_examen_id
WHERE act.mesa_examen_id <> ie.mesa_examen_id
UNION ALL
SELECT 'CURSANDO con examen final', COUNT(*)
FROM instituto.inscripcion_examen ie
JOIN instituto.mesa_examen me ON me.id = ie.mesa_examen_id
JOIN instituto.inscripcion_cursada ic
  ON ic.alumno_id = ie.alumno_id
 AND ic.materia_id = me.materia_id
 AND ic.ciclo_lectivo_id = me.ciclo_lectivo_id
WHERE ic.condicion = 'CURSANDO'
UNION ALL
SELECT 'PROMOCIONADO con examen final', COUNT(*)
FROM instituto.inscripcion_examen ie
JOIN instituto.mesa_examen me ON me.id = ie.mesa_examen_id
JOIN instituto.inscripcion_cursada ic
  ON ic.alumno_id = ie.alumno_id
 AND ic.materia_id = me.materia_id
 AND ic.ciclo_lectivo_id = me.ciclo_lectivo_id
WHERE ic.condicion = 'PROMOCIONADO'
UNION ALL
SELECT 'Notas fuera del rango 1–10', COUNT(*)
FROM instituto.inscripcion_examen
WHERE nota_final IS NOT NULL AND (nota_final < 1 OR nota_final > 10)
UNION ALL
SELECT 'Asistencias con fecha futura', COUNT(*)
FROM instituto.asistencia
WHERE fecha_clase > CURRENT_DATE
UNION ALL
SELECT 'Mesas sin acta', COUNT(*)
FROM instituto.mesa_examen me
WHERE NOT EXISTS (
    SELECT 1 FROM instituto.acta_examen act WHERE act.mesa_examen_id = me.id
);
