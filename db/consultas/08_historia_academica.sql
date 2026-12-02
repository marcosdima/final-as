-- ============================================================================
-- Q8 · FUNCIÓN DE VENTANA — Historia Académica y Promedio Ponderado
-- ----------------------------------------------------------------------------
-- Computa el analítico oficial del alumno con AVG() OVER (PARTITION BY): obtiene el promedio general sin perder el detalle fila por fila de cada materia aprobada.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/08_historia_academica.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT 
    a.legajo,
    a.apellido || ', ' || a.nombre AS alumno,
    m.nombre AS materia,
    m.anio_en_plan,
    me.fecha AS fecha_aprobacion,
    ie.nota_final,
    ROUND(AVG(ie.nota_final) OVER (PARTITION BY a.id), 2) AS promedio_general
FROM instituto.alumno a
JOIN instituto.inscripcion_examen ie ON ie.alumno_id = a.id
JOIN instituto.mesa_examen me ON me.id = ie.mesa_examen_id
JOIN instituto.materia m ON m.id = me.materia_id
WHERE a.legajo = 1001 AND ie.nota_final >= 4.00
ORDER BY m.anio_en_plan, m.nombre;
