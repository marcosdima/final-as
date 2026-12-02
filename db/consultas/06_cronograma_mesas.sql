-- ============================================================================
-- Q6 · AGREGACIÓN + LEFT JOIN — Cronograma de Mesas y Tribunales
-- ----------------------------------------------------------------------------
-- Lista el cronograma de exámenes finales con el tribunal evaluador completo, el estado del acta y el conteo de postulantes, preservando las mesas aún sin acta abierta.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/06_cronograma_mesas.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT 
    me.id AS mesa_id,
    m.nombre AS materia,
    me.fecha,
    me.hora,
    dt.nombre AS docente_titular,
    COALESCE(dob.nombre, 'Sin observador') AS docente_observador,
    act.numero AS numero_acta,
    act.estado AS estado_acta,
    COUNT(ie.id) AS total_inscriptos
FROM instituto.mesa_examen me
JOIN instituto.materia m ON m.id = me.materia_id
JOIN instituto.docente dt ON dt.id = me.docente_titular_id
LEFT JOIN instituto.docente dob ON dob.id = me.docente_observador_id
LEFT JOIN instituto.acta_examen act ON act.mesa_examen_id = me.id
LEFT JOIN instituto.inscripcion_examen ie ON ie.mesa_examen_id = me.id
GROUP BY me.id, m.nombre, me.fecha, me.hora, dt.nombre, dob.nombre, act.numero, act.estado
ORDER BY me.fecha DESC, me.hora;
