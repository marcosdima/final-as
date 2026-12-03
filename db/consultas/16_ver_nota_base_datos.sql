-- ============================================================================
-- 16 · VER NOTA FINAL — Base de Datos 2026
-- ----------------------------------------------------------------------------
-- Solo lectura: muestra las notas y los últimos eventos de auditoría.
--
-- Ejecutar:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off \
--     < db/consultas/16_ver_nota_base_datos.sql
-- ============================================================================

SET search_path TO instituto, public;

-- 1) Notas de Marcos y Nahuel
SELECT
    a.legajo,
    a.apellido || ', ' || a.nombre AS alumno,
    m.nombre AS materia,
    me.fecha AS fecha_mesa,
    act.numero AS acta,
    act.estado AS estado_acta,
    ie.nota_final,
    CASE
        WHEN ie.nota_final IS NULL THEN 'SIN NOTA'
        WHEN ie.nota_final >= 4     THEN 'APROBADO'
        ELSE                             'DESAPROBADO'
    END AS resultado
FROM instituto.inscripcion_examen ie
JOIN instituto.alumno a        ON a.id = ie.alumno_id
JOIN instituto.mesa_examen me  ON me.id = ie.mesa_examen_id
JOIN instituto.materia m       ON m.id = me.materia_id
JOIN instituto.acta_examen act ON act.id = ie.acta_examen_id
WHERE m.nombre = 'Base de Datos'
  AND a.legajo IN (1001, 1002)
ORDER BY a.legajo;

-- 2) Últimos eventos (trigger + procedure)
SELECT id, nivel, origen, mensaje
FROM instituto.log_eventos
ORDER BY id DESC
LIMIT 5;
