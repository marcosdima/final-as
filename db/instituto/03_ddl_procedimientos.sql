-- ============================================================================
-- ISFT 189 — Sistema Integral de Gestión Académica
-- Archivo 03: DDL — Funciones y procedimientos (stored procedures)
-- Motor: PostgreSQL 16+
-- Esquema: instituto
-- Ejecutar DESPUÉS de 01_ddl_tablas.sql y 02_ddl_indices.sql
-- ============================================================================

SET search_path TO instituto, public;

-- ============================================================================
-- Función auxiliar: cualquier rutina escribe un evento con una sola llamada.
-- ============================================================================

CREATE OR REPLACE FUNCTION instituto.fn_log(
    p_nivel   VARCHAR,
    p_origen  VARCHAR,
    p_mensaje TEXT,
    p_detalle JSONB DEFAULT '{}'::jsonb
) RETURNS BIGINT
LANGUAGE plpgsql AS $$
DECLARE
    v_id BIGINT;
BEGIN
    INSERT INTO instituto.log_eventos (nivel, origen, mensaje, detalle)
    VALUES (p_nivel, p_origen, p_mensaje, COALESCE(p_detalle, '{}'::jsonb))
    RETURNING id INTO v_id;

    RETURN v_id;
END;
$$;

COMMENT ON FUNCTION instituto.fn_log(VARCHAR, VARCHAR, TEXT, JSONB) IS
  'Inserta un evento en instituto.log_eventos y devuelve su id';

-- ============================================================================
-- Procedure: cierra un acta de examen con validaciones y registro en el log
-- ============================================================================

CREATE OR REPLACE PROCEDURE instituto.sp_cerrar_acta(p_acta_id BIGINT)
LANGUAGE plpgsql AS $$
DECLARE
    v_estado   instituto.estado_acta;
    v_numero   INT;
    v_total    INT;
    v_cargadas INT;
BEGIN
    -- Bloquea la fila para que dos cierres simultáneos no se pisen.
    SELECT estado, numero
      INTO v_estado, v_numero
      FROM instituto.acta_examen
     WHERE id = p_acta_id
       FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'El acta % no existe', p_acta_id;
    END IF;

    -- Cierre idempotente: si ya está cerrada, se advierte y no se toca nada.
    IF v_estado = 'CERRADA' THEN
        PERFORM instituto.fn_log(
            'WARN', 'sp_cerrar_acta', 'Intento de cerrar un acta ya cerrada',
            jsonb_build_object('acta_id', p_acta_id, 'numero', v_numero)
        );
        RAISE NOTICE 'El acta % (N° %) ya estaba cerrada; no se modificó.',
            p_acta_id, v_numero;
        RETURN;
    END IF;

    -- Métricas para el log: inscriptos y cuántos tienen nota cargada.
    SELECT count(*), count(nota_final)
      INTO v_total, v_cargadas
      FROM instituto.inscripcion_examen
     WHERE acta_examen_id = p_acta_id;

    UPDATE instituto.acta_examen
       SET estado = 'CERRADA',
           fecha_cierre = now()
     WHERE id = p_acta_id;

    PERFORM instituto.fn_log(
        'INFO', 'sp_cerrar_acta', 'Acta cerrada',
        jsonb_build_object(
            'acta_id',    p_acta_id,
            'numero',     v_numero,
            'inscriptos', v_total,
            'con_nota',   v_cargadas
        )
    );

    RAISE NOTICE 'Acta % (N° %) cerrada: % inscriptos, % con nota final.',
        p_acta_id, v_numero, v_total, v_cargadas;
END;
$$;

COMMENT ON PROCEDURE instituto.sp_cerrar_acta(BIGINT) IS
  'Cierra un acta ABIERTA, valida su estado y registra el evento en log_eventos';