-- ============================================================================
-- Q7 · AUDITORÍA — Acta Oficial Cerrada con Calificaciones Definitivas
-- ----------------------------------------------------------------------------
-- Certifica un acta de examen cerrada: número de folio, fecha de cierre, notas finales asentadas y resultado homologado de cada postulante.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/07_acta_oficial.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT 
    act.numero AS numero_acta,
    act.estado AS estado_acta,
    act.fecha_cierre,
    m.nombre AS materia,
    a.legajo,
    a.apellido || ', ' || a.nombre AS alumno,
    ie.nota_final,
    CASE 
        WHEN ie.nota_final >= 4.00 THEN 'APROBADO'
        WHEN ie.nota_final IS NOT NULL THEN 'DESAPROBADO'
        ELSE 'PENDIENTE'
    END AS resultado
FROM instituto.acta_examen act
JOIN instituto.mesa_examen me ON me.id = act.mesa_examen_id
JOIN instituto.materia m ON m.id = me.materia_id
JOIN instituto.inscripcion_examen ie ON ie.mesa_examen_id = me.id
JOIN instituto.alumno a ON a.id = ie.alumno_id
WHERE act.numero = 501
ORDER BY a.apellido, a.nombre;
