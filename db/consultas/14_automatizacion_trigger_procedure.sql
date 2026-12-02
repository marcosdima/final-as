-- ============================================================================
-- AUTOMATIZACIÓN · Trigger de auditoría + procedure de cierre de acta
-- ----------------------------------------------------------------------------
-- Demuestra, paso a paso:
--   1. cómo el trigger trg_log_nota_final audita un UPDATE de nota_final;
--   2. cómo sp_cerrar_acta valida, cierra el acta y registra métricas;
--   3. la idempotencia del procedure (segundo cierre = WARN, sin cambios);
--   4. qué eventos quedan en instituto.log_eventos.
--
-- Se ejecuta sobre el acta 13 (Análisis Matemático II, examen 22, Nahuel
-- Quiñonez), que está ABIERTA y sin nota.
--
-- Todo corre dentro de BEGIN ... ROLLBACK: no deja cambios en la base.
-- Para conservarlos, reemplazá el ROLLBACK final por COMMIT.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/14_automatizacion_trigger_procedure.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script completo.
-- ============================================================================

SET search_path TO instituto, public;

BEGIN;

-- Guarda el último id del log para mostrar solo los eventos de esta prueba.
CREATE TEMP TABLE demo_log_inicio ON COMMIT DROP AS
SELECT COALESCE(MAX(id), 0) AS max_id
FROM instituto.log_eventos;

-- ----------------------------------------------------------------------------
-- 1) ESTADO INICIAL
-- ----------------------------------------------------------------------------
SELECT
    'ANTES' AS momento,
    act.id AS acta_id,
    act.numero,
    act.estado,
    act.fecha_cierre,
    ie.id AS examen_id,
    ie.nota_final,
    a.legajo,
    a.apellido || ', ' || a.nombre AS alumno
FROM instituto.acta_examen act
JOIN instituto.mesa_examen me ON me.id = act.mesa_examen_id
JOIN instituto.inscripcion_examen ie ON ie.mesa_examen_id = me.id
JOIN instituto.alumno a ON a.id = ie.alumno_id
WHERE act.id = 13;

SELECT 'ANTES' AS momento, max_id AS ultimo_evento_log
FROM demo_log_inicio;

-- ----------------------------------------------------------------------------
-- 2) TRIGGER: cargar la nota final
--    AFTER UPDATE OF nota_final dispara fn_log_nota_final, que compara OLD y
--    NEW y escribe el evento con la nota anterior (NULL) y la nueva (8.00).
-- ----------------------------------------------------------------------------
UPDATE instituto.inscripcion_examen
   SET nota_final = 8.00
 WHERE id = 22
   AND nota_final IS NULL;

SELECT 'TRAS UPDATE' AS momento, id AS examen_id, nota_final
FROM instituto.inscripcion_examen
WHERE id = 22;

-- ----------------------------------------------------------------------------
-- 3) PROCEDURE: cerrar el acta
--    Bloquea la fila con FOR UPDATE, cuenta 1 inscripto y 1 nota, la marca
--    CERRADA con fecha_cierre = now() y registra el evento INFO.
-- ----------------------------------------------------------------------------
CALL instituto.sp_cerrar_acta(13);

-- ----------------------------------------------------------------------------
-- 4) IDEMPOTENCIA: volver a cerrarla no la modifica; deja un evento WARN.
-- ----------------------------------------------------------------------------
CALL instituto.sp_cerrar_acta(13);

-- ----------------------------------------------------------------------------
-- 5) ESTADO FINAL
-- ----------------------------------------------------------------------------
SELECT
    'DESPUÉS' AS momento,
    act.id AS acta_id,
    act.numero,
    act.estado,
    act.fecha_cierre,
    ie.id AS examen_id,
    ie.nota_final
FROM instituto.acta_examen act
JOIN instituto.mesa_examen me ON me.id = act.mesa_examen_id
JOIN instituto.inscripcion_examen ie ON ie.mesa_examen_id = me.id
WHERE act.id = 13;

-- ----------------------------------------------------------------------------
-- 6) BITÁCORA generada por esta prueba (solo los eventos nuevos)
-- ----------------------------------------------------------------------------
SELECT l.id, l.fecha, l.nivel, l.origen, l.mensaje, l.detalle
FROM instituto.log_eventos l
CROSS JOIN demo_log_inicio d
WHERE l.id > d.max_id
ORDER BY l.id;

-- ----------------------------------------------------------------------------
-- 7) DESHACER LA PRUEBA
--    Cambiá ROLLBACK por COMMIT si querés conservar el cierre y los eventos.
-- ----------------------------------------------------------------------------
ROLLBACK;
