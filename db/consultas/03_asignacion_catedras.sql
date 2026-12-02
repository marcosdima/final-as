-- ============================================================================
-- Q3 · RIGHT JOIN — Asignación de Cátedras vs Oferta Curricular
-- ----------------------------------------------------------------------------
-- Asocia docentes designados a cada materia mediante un RIGHT JOIN sobre la tabla curricular, revelando materias del ciclo lectivo que aún no poseen docente designado.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/03_asignacion_catedras.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT 
    m.id AS materia_id,
    m.nombre AS materia,
    m.anio_en_plan,
    am.ciclo_lectivo_id,
    COALESCE(am.cargo::text, 'SIN_CARGO') AS cargo_docente,
    COALESCE(d.nombre, 'VACANTE / SIN DOCENTE') AS docente_designado
FROM instituto.asignacion_materia am
INNER JOIN instituto.docente d ON d.id = am.docente_id
RIGHT JOIN instituto.materia m ON m.id = am.materia_id AND am.ciclo_lectivo_id = 2
ORDER BY m.anio_en_plan, m.nombre;
