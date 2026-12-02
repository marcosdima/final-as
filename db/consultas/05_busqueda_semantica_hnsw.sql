-- ============================================================================
-- Q5 · USO DE ÍNDICE — Búsqueda Semántica con Índice HNSW (Coseno <=>)
-- ----------------------------------------------------------------------------
-- Recuperación vectorial de fragmentos documentales por similitud semántica forzando Index Scan sobre el índice HNSW 'idx_vectoriales_hnsw' (distancia coseno <=>). El vector de consulta del ejemplo se toma de un fragmento ya indexado; los documentos, fragmentos y similitudes son reales.
--
-- Ejecutar con Docker:
--   docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off < db/consultas/05_busqueda_semantica_hnsw.sql
-- O abrir este archivo en DBeaver y ejecutarlo como script.
-- ============================================================================

SET search_path TO instituto, public;

-- La consulta usa como vector de búsqueda el embedding de un fragmento ya
-- indexado (id = 7), para poder ejecutarse sin depender del modelo de
-- embeddings. En producción, reemplazá q.embedding por el vector(384)
-- generado a partir del texto que busca el usuario.
SET enable_seqscan = OFF;

WITH q AS (
    SELECT embedding
    FROM isft189.documentos_vectoriales
    WHERE id = 7
)
SELECT
    dv.id AS vector_id,
    dm.titulo AS documento_origen,
    dm.tipo_documento,
    ROUND((1 - (dv.embedding <=> q.embedding))::numeric, 4) AS similitud_coseno,
    LEFT(dv.contenido, 160) || '...' AS fragmento_recuperado
FROM isft189.documentos_vectoriales dv
INNER JOIN isft189.documentos_metadata dm ON dm.id = dv.documento_id
CROSS JOIN q
WHERE dm.activo = TRUE
  AND dv.id <> 7
ORDER BY dv.embedding <=> q.embedding
LIMIT 5;

SET enable_seqscan = ON;
