-- ============================================================================
-- Q9 · Ranking de alumnos por promedio de finales
-- ----------------------------------------------------------------------------
-- Ordena a los alumnos por promedio de finales aprobados y numera los puestos con RANK().
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/09_ranking_promedios.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT
    a.legajo,
    a.apellido || ', ' || a.nombre AS alumno,
    COUNT(*) AS finales_aprobados,
    ROUND(AVG(ie.nota_final), 2) AS promedio,
    RANK() OVER (ORDER BY AVG(ie.nota_final) DESC) AS puesto
FROM instituto.alumno a
JOIN instituto.inscripcion_examen ie ON ie.alumno_id = a.id
WHERE ie.nota_final >= 4.00
GROUP BY a.id, a.legajo, a.apellido, a.nombre
ORDER BY promedio DESC, alumno;
