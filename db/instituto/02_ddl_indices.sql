-- ============================================================================
-- ISFT 189 — Sistema Integral de Gestión Académica
-- Archivo 02: DDL — Índices B-Tree
-- Motor: PostgreSQL 16+
-- Esquema: instituto
-- Ejecutar DESPUÉS de 01_ddl_tablas.sql
-- ============================================================================

SET search_path TO instituto, public;

-- ============================================================================
-- Índices de PK-SEC: Seguridad, acceso y avisos
-- ============================================================================

CREATE INDEX idx_usuario_rol ON instituto.usuario (rol);
CREATE INDEX idx_usuario_activo ON instituto.usuario (activo);

CREATE INDEX idx_aviso_fecha ON instituto.aviso (fecha_publicacion DESC);
CREATE INDEX idx_aviso_dirigido ON instituto.aviso (dirigido_a);

-- ============================================================================
-- Índices de PK-CUR: Estructura curricular y ciclo lectivo
-- ============================================================================

CREATE INDEX idx_plan_estudio_carrera ON instituto.plan_estudio (carrera_id);

CREATE INDEX idx_materia_plan ON instituto.materia (plan_estudio_id);
CREATE INDEX idx_materia_anio ON instituto.materia (anio_en_plan);

CREATE INDEX idx_correlatividad_materia ON instituto.correlatividad (materia_id);
CREATE INDEX idx_correlatividad_requisito ON instituto.correlatividad (materia_correlativa_id);

CREATE INDEX idx_periodo_inscripcion_ciclo ON instituto.periodo_inscripcion (ciclo_lectivo_id);

-- ============================================================================
-- Índices de PK-ALU: Gestión de alumnos y legajos
-- ============================================================================

CREATE INDEX idx_alumno_apellido_nombre ON instituto.alumno (apellido, nombre);
CREATE INDEX idx_alumno_estado ON instituto.alumno (estado);

CREATE INDEX idx_inscripcion_carrera_alumno ON instituto.inscripcion_carrera (alumno_id);
CREATE INDEX idx_inscripcion_carrera_carrera ON instituto.inscripcion_carrera (carrera_id);

-- ============================================================================
-- Índices de PK-DOC: Planta docente y asignaciones
-- ============================================================================

CREATE INDEX idx_docente_nombre ON instituto.docente (nombre);

CREATE INDEX idx_asignacion_materia_docente ON instituto.asignacion_materia (docente_id);
CREATE INDEX idx_asignacion_materia_materia_ciclo ON instituto.asignacion_materia (materia_id, ciclo_lectivo_id);

-- ============================================================================
-- Índices de PK-CURS: Cursadas, asistencias y calificaciones parciales
-- ============================================================================

CREATE INDEX idx_inscripcion_cursada_alumno ON instituto.inscripcion_cursada (alumno_id);
CREATE INDEX idx_inscripcion_cursada_materia_ciclo ON instituto.inscripcion_cursada (materia_id, ciclo_lectivo_id);
CREATE INDEX idx_inscripcion_cursada_condicion ON instituto.inscripcion_cursada (condicion);

CREATE INDEX idx_asistencia_cursada ON instituto.asistencia (inscripcion_cursada_id);

CREATE INDEX idx_calificacion_parcial_cursada ON instituto.calificacion_parcial (inscripcion_cursada_id);

-- ============================================================================
-- Índices de PK-EXAM: Mesas de examen final y actas oficiales
-- ============================================================================

CREATE INDEX idx_mesa_examen_materia ON instituto.mesa_examen (materia_id);
CREATE INDEX idx_mesa_examen_fecha ON instituto.mesa_examen (fecha);
CREATE INDEX idx_mesa_examen_titular ON instituto.mesa_examen (docente_titular_id);
CREATE INDEX idx_mesa_examen_observador ON instituto.mesa_examen (docente_observador_id);

CREATE INDEX idx_inscripcion_examen_alumno ON instituto.inscripcion_examen (alumno_id);
CREATE INDEX idx_inscripcion_examen_mesa ON instituto.inscripcion_examen (mesa_examen_id);
CREATE INDEX idx_inscripcion_examen_acta ON instituto.inscripcion_examen (acta_examen_id);

-- ============================================================================
-- Índices de PK-DOCUM: Gestión documental institucional
-- ============================================================================

CREATE INDEX idx_plantilla_documento_tipo ON instituto.plantilla_documento (tipo_acta);

-- ============================================================================
-- Índices de log de eventos (automatización)
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_log_eventos_fecha ON instituto.log_eventos (fecha DESC);
CREATE INDEX IF NOT EXISTS idx_log_eventos_origen ON instituto.log_eventos (origen);