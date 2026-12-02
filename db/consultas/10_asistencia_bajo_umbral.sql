-- ============================================================================
-- Q10 · Asistencias por debajo del 75%
-- ----------------------------------------------------------------------------
-- Calcula el presentismo por cursada y deja solo las que no alcanzan el mínimo reglamentario del 75%.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/10_asistencia_bajo_umbral.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT
    a.legajo,
    a.apellido || ', ' || a.nombre AS alumno,
    m.nombre AS materia,
    ic.condicion,
    COUNT(asi.id) AS total_clases,
    COUNT(*) FILTER (WHERE asi.presente) AS presentes,
    ROUND(100.0 * COUNT(*) FILTER (WHERE asi.presente) / COUNT(asi.id), 2) AS porcentaje
FROM instituto.inscripcion_cursada ic
JOIN instituto.alumno a ON a.id = ic.alumno_id
JOIN instituto.materia m ON m.id = ic.materia_id
JOIN instituto.asistencia asi ON asi.inscripcion_cursada_id = ic.id
GROUP BY a.legajo, a.apellido, a.nombre, m.nombre, ic.condicion
HAVING 100.0 * COUNT(*) FILTER (WHERE asi.presente) / COUNT(asi.id) < 75
ORDER BY porcentaje, a.legajo;
