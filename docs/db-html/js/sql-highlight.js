/* sql-highlight — fragmento de index.html (split sin build) */
// Resaltado de sintaxis SQL (sin dependencias externas)
/* ==========================================================================
   RESALTADO DE SINTAXIS SQL (sin dependencias externas)
   Resalta los bloques marcados con data-sql y el panel de consultas.
   ========================================================================== */
const SQL_KEYWORDS = [
  'SELECT','FROM','WHERE','INNER','LEFT','RIGHT','OUTER','FULL','JOIN','ON','AND','OR',
  'NOT','EXISTS','NULL','AS','ORDER','BY','GROUP','HAVING','LIMIT','INSERT','INTO','VALUES',
  'UPDATE','SET','DELETE','CREATE','REPLACE','FUNCTION','PROCEDURE','RETURNS','RETURN',
  'BEGIN','END','DECLARE','IF','THEN','ELSE','ELSIF','RAISE','EXCEPTION','NOTICE','FOUND',
  'RETURNING','LANGUAGE','TRIGGER','BEFORE','AFTER','EACH','ROW','EXECUTE','WHEN','CASE',
  'IN','BETWEEN','IS','TRUE','FALSE','DEFAULT','PRIMARY','KEY','FOREIGN','REFERENCES',
  'CONSTRAINT','CHECK','UNIQUE','INDEX','USING','WITH','OVER','PARTITION','DISTINCT',
  'COALESCE','SECURITY','DEFINER','VOID','NEW','OLD','PLPGSQL','BIGINT','INT','TEXT',
  'NUMERIC','TIMESTAMPTZ','DATE','BOOLEAN','VARCHAR','ERRCODE','CURRENT_DATE','USING'
];
const SQL_FUNCTIONS = ['string_agg','count','avg','round','coalesce','now','length','btrim',
  'current_date','left','right','to_char','concat','to_jsonb'];

function highlightSqlText(raw) {
  let s = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // 1) comentarios de una línea
  s = s.replace(/(--[^\n]*)/g, '<span class="cm">$1</span>');
  // 2) literales de cadena
  s = s.replace(/('[^'\n]*')/g, '<span class="st">$1</span>');
  // 3) palabras clave y funciones
  const kw = SQL_KEYWORDS.join('|');
  const fn = SQL_FUNCTIONS.join('|');
  s = s.replace(new RegExp(`\\b(${kw})\\b`, 'g'), '<span class="kw">$1</span>');
  s = s.replace(new RegExp(`\\b(${fn})\\b`, 'g'), '<span class="fn">$1</span>');

  return s;
}

function highlightCodeBlocks() {
  document.querySelectorAll('pre[data-sql]:not([data-highlighted])').forEach(pre => {
    pre.innerHTML = highlightSqlText(pre.textContent);
    pre.setAttribute('data-highlighted', '1');
  });
}

