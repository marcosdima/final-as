-- ============================================================================
-- Q1 · INNER JOIN — Estructura Curricular y Asignaturas Vigentes
-- ----------------------------------------------------------------------------
-- Cruza estrictamente carreras, planes de estudio vigentes y sus materias correspondientes con carga horaria y año de cursada.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/01_estructura_curricular.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT 
    c.nombre AS carrera,
    p.anio AS anio_plan,
    p.resolucion,
    m.anio_en_plan AS anio_cursada,
    m.nombre AS materia,
    m.carga_horaria
FROM instituto.carrera c
INNER JOIN instituto.plan_estudio p ON p.carrera_id = c.id
INNER JOIN instituto.materia m ON m.plan_estudio_id = p.id
WHERE p.vigente = TRUE
ORDER BY c.nombre, m.anio_en_plan, m.nombre;
