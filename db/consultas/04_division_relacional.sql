-- ============================================================================
-- Q4 · DIVISIÓN RELACIONAL — Alumnos que Regularizaron Todo 1° Año
-- ----------------------------------------------------------------------------
-- Operación algebraica de división relacional (R ÷ S): identifica a los estudiantes que han cursado y obtenido condición REGULAR o PROMOCIONADO en la totalidad de las materias del 1° año de su plan.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/04_division_relacional.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

SELECT 
    a.id AS alumno_id,
    a.legajo,
    a.apellido || ', ' || a.nombre AS alumno,
    c.nombre AS carrera
FROM instituto.alumno a
INNER JOIN instituto.inscripcion_carrera ic_car ON ic_car.alumno_id = a.id
INNER JOIN instituto.carrera c ON c.id = ic_car.carrera_id
INNER JOIN instituto.plan_estudio pe ON pe.carrera_id = c.id AND pe.vigente = TRUE
WHERE NOT EXISTS (
    -- Materias de 1° año del plan que el estudiante NO ha regularizado
    SELECT m.id 
    FROM instituto.materia m
    WHERE m.plan_estudio_id = pe.id
      AND m.anio_en_plan = 1
      AND NOT EXISTS (
          SELECT 1 
          FROM instituto.inscripcion_cursada ic
          WHERE ic.alumno_id = a.id
            AND ic.materia_id = m.id
            AND ic.condicion IN ('REGULAR', 'PROMOCIONADO')
      )
);
