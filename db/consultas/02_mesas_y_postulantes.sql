-- ============================================================================
-- Q2 · LEFT JOIN — Mesas de Examen y Postulantes Inscriptos
-- ----------------------------------------------------------------------------
-- Lista todas las mesas de examen programadas junto con sus inscriptos, preservando turnos que no posean postulantes matriculados (NULL).
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/02_mesas_y_postulantes.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT 
    me.id AS mesa_id,
    m.nombre AS materia,
    me.fecha AS fecha_mesa,
    dt.nombre AS docente_titular,
    a.legajo AS legajo_alumno,
    COALESCE(a.apellido || ', ' || a.nombre, 'SIN_INSCRIPTOS') AS alumno,
    ie.nota_final,
    COALESCE(act.estado::text, 'SIN_ACTA') AS estado_acta
FROM instituto.mesa_examen me
INNER JOIN instituto.materia m ON m.id = me.materia_id
INNER JOIN instituto.docente dt ON dt.id = me.docente_titular_id
LEFT JOIN instituto.acta_examen act ON act.mesa_examen_id = me.id
LEFT JOIN instituto.inscripcion_examen ie ON ie.mesa_examen_id = me.id
LEFT JOIN instituto.alumno a ON a.id = ie.alumno_id
ORDER BY me.fecha DESC, m.nombre;
