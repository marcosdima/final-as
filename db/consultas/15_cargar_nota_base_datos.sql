-- ============================================================================
-- 15 · CARGAR NOTA FINAL — Base de Datos 2026
-- ----------------------------------------------------------------------------
-- ANTES DE EJECUTAR: cambiá 8.00 y 9.00 por las notas reales (1 a 10).
-- El trigger registra el cambio solo; el CALL cierra el acta.
--
-- Ejecutar:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off \
--     < db/consultas/15_cargar_nota_base_datos.sql
-- ============================================================================

SET search_path TO instituto, public;

-- Marcos (legajo 1001) — CAMBIAR 8.00
UPDATE instituto.inscripcion_examen ie
   SET nota_final = 8.00
  FROM instituto.alumno a
 WHERE a.id = ie.alumno_id
   AND a.legajo = 1001
   AND ie.mesa_examen_id = 11;   -- Base de Datos, 15/12/2026

-- Nahuel (legajo 1002) — CAMBIAR 9.00
UPDATE instituto.inscripcion_examen ie
   SET nota_final = 9.00
  FROM instituto.alumno a
 WHERE a.id = ie.alumno_id
   AND a.legajo = 1002
   AND ie.mesa_examen_id = 11;

-- Cerrar el acta (si no querés cerrarla, comentá esta línea)
CALL instituto.sp_cerrar_acta(11);
