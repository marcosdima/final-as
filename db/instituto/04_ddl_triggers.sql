-- ============================================================================
-- ISFT 189 — Sistema Integral de Gestión Académica
-- Archivo 04: DDL — Triggers y funciones de trigger
-- Motor: PostgreSQL 16+
-- Esquema: instituto
-- Ejecutar DESPUÉS de 01_ddl_tablas.sql, 02_ddl_indices.sql y 03_ddl_procedimientos.sql
-- ============================================================================

SET search_path TO instituto, public;

-- ============================================================================
-- Trigger: audita cambios de la nota final en inscripcion_examen
-- AFTER UPDATE OF nota_final → solo actúa cuando se toca esa columna.
-- ============================================================================

CREATE OR REPLACE FUNCTION instituto.fn_log_nota_final()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
    -- Compara OLD vs NEW: si la nota no cambió, no ensucia el log.
    IF NEW.nota_final IS DISTINCT FROM OLD.nota_final THEN
        PERFORM instituto.fn_log(
            'INFO',
            'trg_nota_final',
            'Nota final modificada',
            jsonb_build_object(
                'inscripcion_examen_id', NEW.id,
                'alumno_id',             NEW.alumno_id,
                'mesa_examen_id',        NEW.mesa_examen_id,
                'nota_anterior',         OLD.nota_final,
                'nota_nueva',            NEW.nota_final
            )
        );
    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION instituto.fn_log_nota_final() IS
  'Trigger: registra en log_eventos el valor anterior y nuevo de la nota final';

DROP TRIGGER IF EXISTS trg_log_nota_final ON instituto.inscripcion_examen;

CREATE TRIGGER trg_log_nota_final
AFTER UPDATE OF nota_final ON instituto.inscripcion_examen
FOR EACH ROW
EXECUTE FUNCTION instituto.fn_log_nota_final();