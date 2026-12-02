-- ============================================================================
-- Q12 · Cursadas sin correlatividad PARA_CURSAR
-- ----------------------------------------------------------------------------
-- Control: detecta inscripciones a cursada cuyo requisito PARA_CURSAR no está regularizado ni promocionado.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/12_cursadas_sin_correlatividad.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

-- En la carga de demostración devuelve 1 caso: Castro, Mateo cursa Programación
-- mientras Introducción a la programación sigue en CURSANDO. Sirve como ejemplo
-- de hallazgo: la consulta detecta la inscripción fuera de correlatividad.
SELECT
    a.legajo,
    a.apellido || ', ' || a.nombre AS alumno,
    m.nombre AS materia_cursada,
    ic.condicion,
    corr.tipo AS tipo_requisito,
    m_req.nombre AS requisito_faltante
FROM instituto.inscripcion_cursada ic
JOIN instituto.alumno a ON a.id = ic.alumno_id
JOIN instituto.materia m ON m.id = ic.materia_id
JOIN instituto.correlatividad corr ON corr.materia_id = m.id AND corr.tipo = 'PARA_CURSAR'
JOIN instituto.materia m_req ON m_req.id = corr.materia_correlativa_id
WHERE ic.condicion IN ('CURSANDO', 'REGULAR')
  AND NOT EXISTS (
      SELECT 1
      FROM instituto.inscripcion_cursada ic2
      WHERE ic2.alumno_id = ic.alumno_id
        AND ic2.materia_id = m_req.id
        AND ic2.condicion IN ('REGULAR', 'PROMOCIONADO')
  )
ORDER BY a.legajo, m.anio_en_plan, m.nombre, m_req.nombre;
