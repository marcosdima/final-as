-- ============================================================================
-- Q11 · Finales pendientes por mesa
-- ----------------------------------------------------------------------------
-- Lista las actas abiertas con alumnos inscriptos que todavía no tienen nota final cargada.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/11_finales_pendientes.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT
    me.id AS mesa_id,
    m.nombre AS materia,
    me.fecha,
    act.numero AS numero_acta,
    a.legajo,
    a.apellido || ', ' || a.nombre AS alumno,
    ie.nota_final
FROM instituto.mesa_examen me
JOIN instituto.materia m ON m.id = me.materia_id
JOIN instituto.acta_examen act ON act.mesa_examen_id = me.id
JOIN instituto.inscripcion_examen ie ON ie.mesa_examen_id = me.id
JOIN instituto.alumno a ON a.id = ie.alumno_id
WHERE act.estado = 'ABIERTA'
  AND ie.nota_final IS NULL
ORDER BY me.fecha, m.nombre, a.legajo;
