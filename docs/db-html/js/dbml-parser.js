/* dbml-parser.js — Parser liviano de DBML para el visor de diagramas.
   Soporta Project, Enum, Table (columnas, atributos, indexes, Note),
   TableGroup y Ref (externos e inline). Sin dependencias externas. */
(function (root) {
  'use strict';

  function stripComments(source) {
    var out = '';
    var i = 0;
    var n = source.length;
    while (i < n) {
      var ch = source[i];
      var next = source[i + 1];

      // Triple-quoted string '''...'''
      if (ch === "'" && source.slice(i, i + 3) === "'''") {
        var endTriple = source.indexOf("'''", i + 3);
        if (endTriple === -1) {
          out += source.slice(i);
          break;
        }
        out += source.slice(i, endTriple + 3);
        i = endTriple + 3;
        continue;
      }

      // Single, double, or backtick quoted strings
      if (ch === "'" || ch === '"' || ch === '`') {
        var quote = ch;
        out += ch;
        i++;
        while (i < n) {
          var c = source[i];
          out += c;
          if (c === '\\' && i + 1 < n) {
            i++;
            out += source[i];
          } else if (c === quote) {
            i++;
            break;
          }
          i++;
        }
        continue;
      }

      // Line comment //
      if (ch === '/' && next === '/') {
        while (i < n && source[i] !== '\n') i++;
        continue;
      }

      // Block comment /* ... */
      if (ch === '/' && next === '*') {
        var endBlock = source.indexOf('*/', i + 2);
        if (endBlock === -1) break;
        i = endBlock + 2;
        continue;
      }

      out += ch;
      i++;
    }
    return out;
  }

  function findMatchingBrace(text, openIdx) {
    var depth = 0;
    var i = openIdx;
    var n = text.length;
    while (i < n) {
      var ch = text[i];
      if (ch === "'" && text.slice(i, i + 3) === "'''") {
        var endT = text.indexOf("'''", i + 3);
        i = endT === -1 ? n : endT + 3;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        var q = ch;
        i++;
        while (i < n) {
          if (text[i] === '\\') { i += 2; continue; }
          if (text[i] === q) { i++; break; }
          i++;
        }
        continue;
      }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) return i;
      }
      i++;
    }
    return -1;
  }

  function unquote(val) {
    if (!val) return '';
    val = val.trim();
    if (val.slice(0, 3) === "'''" && val.slice(-3) === "'''") {
      return val.slice(3, -3).trim();
    }
    if ((val[0] === "'" && val[val.length - 1] === "'") ||
        (val[0] === '"' && val[val.length - 1] === '"') ||
        (val[0] === '`' && val[val.length - 1] === '`')) {
      return val.slice(1, -1);
    }
    return val;
  }

  function splitBracketItems(content) {
    var items = [];
    var cur = '';
    var i = 0;
    var quote = null;
    while (i < content.length) {
      var ch = content[i];
      if (quote) {
        cur += ch;
        if (ch === '\\' && i + 1 < content.length) {
          i++;
          cur += content[i];
        } else if (ch === quote) {
          quote = null;
        }
      } else {
        if (ch === "'" || ch === '"' || ch === '`') {
          quote = ch;
          cur += ch;
        } else if (ch === ',') {
          if (cur.trim()) items.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      i++;
    }
    if (cur.trim()) items.push(cur.trim());
    return items;
  }

  function splitLinesSmart(body) {
    var lines = [];
    var cur = '';
    var i = 0;
    var quote = null;
    var triple = false;
    var bracketDepth = 0;
    while (i < body.length) {
      var ch = body[i];
      if (triple) {
        if (body.slice(i, i + 3) === "'''") {
          cur += "'''";
          i += 3;
          triple = false;
          continue;
        }
        cur += ch;
        i++;
        continue;
      }
      if (quote) {
        cur += ch;
        if (ch === '\\' && i + 1 < body.length) {
          i++;
          cur += body[i];
        } else if (ch === quote) {
          quote = null;
        }
        i++;
        continue;
      }
      if (ch === "'" && body.slice(i, i + 3) === "'''") {
        triple = true;
        cur += "'''";
        i += 3;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        quote = ch;
        cur += ch;
        i++;
        continue;
      }
      if (ch === '[') bracketDepth++;
      else if (ch === ']' && bracketDepth > 0) bracketDepth--;

      if (ch === '\n' && bracketDepth === 0) {
        if (cur.trim()) lines.push(cur.trim());
        cur = '';
        i++;
        continue;
      }
      cur += ch;
      i++;
    }
    if (cur.trim()) lines.push(cur.trim());
    return lines;
  }

  function parseSettings(bracketStr) {
    var attrs = {
      pk: false,
      increment: false,
      notNull: false,
      nullable: false,
      unique: false,
      defaultVal: null,
      note: null,
      refs: [],
      deleteAction: null,
      updateAction: null
    };
    if (!bracketStr) return attrs;

    var inner = bracketStr.trim();
    if (inner[0] === '[' && inner[inner.length - 1] === ']') {
      inner = inner.slice(1, -1);
    }

    var items = splitBracketItems(inner);
    items.forEach(function (item) {
      var lower = item.toLowerCase();
      if (lower === 'pk' || lower === 'primary key') attrs.pk = true;
      else if (lower === 'increment') attrs.increment = true;
      else if (lower === 'not null') attrs.notNull = true;
      else if (lower === 'null') attrs.nullable = true;
      else if (lower === 'unique') attrs.unique = true;
      else {
        var colonIdx = item.indexOf(':');
        if (colonIdx !== -1) {
          var key = item.slice(0, colonIdx).trim().toLowerCase();
          var val = item.slice(colonIdx + 1).trim();
          if (key === 'default') attrs.defaultVal = unquote(val);
          else if (key === 'note') attrs.note = unquote(val);
          else if (key === 'delete') attrs.deleteAction = unquote(val);
          else if (key === 'update') attrs.updateAction = unquote(val);
          else if (key === 'ref') attrs.refs.push(val);
        }
      }
    });
    return attrs;
  }

  function parseEndpoint(raw) {
    var clean = raw.trim();
    var parts = clean.split('.');
    // Support schema.table.col or table.col
    var colRaw = parts.length >= 2 ? parts[parts.length - 1] : '';
    var tableRaw = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    var schema = parts.length >= 3 ? parts[0] : null;
    // Handle composite (col1, col2)
    colRaw = colRaw.replace(/^\(|\)$/g, '').split(',')[0].trim();
    return {
      schema: schema ? unquote(schema) : null,
      table: unquote(tableRaw),
      column: unquote(colRaw)
    };
  }

  function parseRefExpression(expr, inlineAttrs) {
    var bracketMatch = expr.match(/\[([\s\S]*)\]\s*$/);
    var settings = inlineAttrs || (bracketMatch ? parseSettings('[' + bracketMatch[1] + ']') : parseSettings(''));
    var clean = bracketMatch ? expr.slice(0, bracketMatch.index).trim() : expr.trim();

    // Match operator: <>, >, <, -
    var opMatch = clean.match(/^(.+?)\s*(<>|>|<|-)\s*(.+)$/);
    if (!opMatch) return null;

    var left = parseEndpoint(opMatch[1]);
    var op = opMatch[2];
    var right = parseEndpoint(opMatch[3]);

    return {
      fromTable: left.table,
      fromCol: left.column,
      toTable: right.table,
      toCol: right.column,
      op: op,
      onDelete: settings.deleteAction,
      onUpdate: settings.updateAction
    };
  }

  function parseTableBody(tableName, body, aliases, fkCols) {
    var columns = [];
    var indexes = [];
    var note = null;
    var inlineRefs = [];

    var i = 0;
    var cleanLines = [];
    // Extract nested blocks like `indexes { ... }` or `Note { ... }` before line-splitting
    while (i < body.length) {
      // Skip whitespace
      while (i < body.length && /\s/.test(body[i])) i++;
      if (i >= body.length) break;

      var rest = body.slice(i);
      var idxBlockMatch = rest.match(/^(indexes|Note)\s*\{/i);
      if (idxBlockMatch) {
        var keyword = idxBlockMatch[1].toLowerCase();
        var bracePos = i + idxBlockMatch[0].length - 1;
        var closePos = findMatchingBrace(body, bracePos);
        if (closePos !== -1) {
          var innerBlock = body.slice(bracePos + 1, closePos).trim();
          if (keyword === 'indexes') {
            splitLinesSmart(innerBlock).forEach(function (l) {
              indexes.push(l);
            });
          } else if (keyword === 'note') {
            note = unquote(innerBlock);
          }
          i = closePos + 1;
          continue;
        }
      }

      // Take up to next newline (respecting brackets & quotes)
      var chunk = '';
      var quote = null;
      var triple = false;
      var bDepth = 0;
      while (i < body.length) {
        var ch = body[i];
        if (triple) {
          if (body.slice(i, i + 3) === "'''") {
            chunk += "'''";
            i += 3;
            triple = false;
            continue;
          }
          chunk += ch;
          i++;
          continue;
        }
        if (quote) {
          chunk += ch;
          if (ch === '\\' && i + 1 < body.length) {
            i++;
            chunk += body[i];
          } else if (ch === quote) {
            quote = null;
          }
          i++;
          continue;
        }
        if (ch === "'" && body.slice(i, i + 3) === "'''") {
          triple = true;
          chunk += "'''";
          i += 3;
          continue;
        }
        if (ch === "'" || ch === '"' || ch === '`') {
          quote = ch;
          chunk += ch;
          i++;
          continue;
        }
        if (ch === '[') bDepth++;
        else if (ch === ']' && bDepth > 0) bDepth--;
        if (ch === '\n' && bDepth === 0) {
          i++;
          break;
        }
        chunk += ch;
        i++;
      }
      if (chunk.trim()) cleanLines.push(chunk.trim());
    }

    cleanLines.forEach(function (line) {
      var noteMatch = line.match(/^Note\s*:\s*([\s\S]+)$/i);
      if (noteMatch) {
        note = unquote(noteMatch[1]);
        return;
      }

      var bracketMatch = line.match(/\[([\s\S]*)\]\s*$/);
      var settings = bracketMatch ? parseSettings('[' + bracketMatch[1] + ']') : parseSettings('');
      var head = (bracketMatch ? line.slice(0, bracketMatch.index) : line).trim();
      if (!head) return;

      // Split first token (column name) and remaining tokens (type)
      var spaceIdx = head.search(/\s/);
      if (spaceIdx === -1) return;
      var colName = unquote(head.slice(0, spaceIdx));
      var colType = head.slice(spaceIdx).trim();

      if (settings.refs.length) {
        settings.refs.forEach(function (r) {
          var m = r.match(/^(<>|>|<|-)\s*(.+)$/);
          if (m) {
            var target = parseEndpoint(m[2]);
            inlineRefs.push({
              fromTable: tableName,
              fromCol: colName,
              toTable: target.table,
              toCol: target.column,
              op: m[1],
              onDelete: settings.deleteAction,
              onUpdate: settings.updateAction
            });
            fkCols[tableName + '.' + colName] = true;
          }
        });
      }

      columns.push({
        name: colName,
        type: colType,
        pk: settings.pk,
        increment: settings.increment,
        notNull: settings.notNull,
        nullable: settings.nullable,
        unique: settings.unique,
        defaultVal: settings.defaultVal,
        note: settings.note,
        isFk: false
      });
    });

    return {
      columns: columns,
      indexes: indexes,
      note: note,
      inlineRefs: inlineRefs
    };
  }

  function parseDbml(rawText) {
    var text = stripComments(rawText || '');
    var project = null;
    var enums = [];
    var enumMap = {};
    var tables = [];
    var tableMap = {};
    var aliases = {};
    var tableGroups = [];
    var tableToGroup = {};
    var refs = [];
    var fkCols = {};

    var i = 0;
    var n = text.length;

    while (i < n) {
      while (i < n && /\s/.test(text[i])) i++;
      if (i >= n) break;

      var rest = text.slice(i);

      // Project block
      var projMatch = rest.match(/^Project\b([^{]*)\{/i);
      if (projMatch) {
        var pBrace = i + projMatch[0].length - 1;
        var pClose = findMatchingBrace(text, pBrace);
        if (pClose !== -1) {
          project = { name: unquote(projMatch[1].trim()) || 'Project' };
          i = pClose + 1;
          continue;
        }
      }

      // Enum block
      var enumMatch = rest.match(/^Enum\s+([^\s{]+)\s*\{/i);
      if (enumMatch) {
        var eBrace = i + enumMatch[0].length - 1;
        var eClose = findMatchingBrace(text, eBrace);
        if (eClose !== -1) {
          var enumName = unquote(enumMatch[1]);
          var enumBody = text.slice(eBrace + 1, eClose);
          var values = splitLinesSmart(enumBody).map(function (l) {
            return unquote(l.replace(/\[[\s\S]*\]$/, '').trim());
          }).filter(Boolean);
          var enumObj = { name: enumName, values: values };
          enums.push(enumObj);
          enumMap[enumName] = enumObj;
          i = eClose + 1;
          continue;
        }
      }

      // TableGroup block
      var tgMatch = rest.match(/^TableGroup\s+([^\s{]+)\s*\{/i);
      if (tgMatch) {
        var gBrace = i + tgMatch[0].length - 1;
        var gClose = findMatchingBrace(text, gBrace);
        if (gClose !== -1) {
          var groupName = unquote(tgMatch[1]);
          var groupBody = text.slice(gBrace + 1, gClose);
          var members = splitLinesSmart(groupBody).map(function (l) {
            var p = l.split('.');
            return unquote(p[p.length - 1]);
          }).filter(Boolean);
          tableGroups.push({ name: groupName, tables: members });
          members.forEach(function (t) { tableToGroup[t] = groupName; });
          i = gClose + 1;
          continue;
        }
      }

      // Table block
      var tblMatch = rest.match(/^Table\s+([^{\n]+)\{/i);
      if (tblMatch) {
        var tBrace = i + tblMatch[0].length - 1;
        var tClose = findMatchingBrace(text, tBrace);
        if (tClose !== -1) {
          var headerRaw = tblMatch[1].replace(/\[[\s\S]*\]\s*$/, '').trim();
          var aliasMatch = headerRaw.match(/^(.+?)\s+as\s+([^\s]+)$/i);
          var fullName = aliasMatch ? aliasMatch[1].trim() : headerRaw;
          var alias = aliasMatch ? unquote(aliasMatch[2]) : null;
          var nameParts = fullName.split('.');
          var schema = nameParts.length > 1 ? unquote(nameParts[0]) : 'public';
          var tableName = unquote(nameParts[nameParts.length - 1]);

          if (alias) aliases[alias] = tableName;

          var parsed = parseTableBody(tableName, text.slice(tBrace + 1, tClose), aliases, fkCols);
          var isStub = parsed.columns.length === 1 &&
                       parsed.columns[0].name === 'id' &&
                       !parsed.note &&
                       parsed.indexes.length === 0;

          var tblObj = {
            name: tableName,
            schema: schema,
            alias: alias,
            columns: parsed.columns,
            indexes: parsed.indexes,
            note: parsed.note,
            group: null,
            isStub: isStub
          };
          tables.push(tblObj);
          tableMap[tableName] = tblObj;
          parsed.inlineRefs.forEach(function (r) { refs.push(r); });

          i = tClose + 1;
          continue;
        }
      }

      // Ref block `Ref [name] { ... }` or single-line `Ref [name]: ...`
      var refBlockMatch = rest.match(/^Ref\b([^:{\n]*)\{/i);
      if (refBlockMatch) {
        var rBrace = i + refBlockMatch[0].length - 1;
        var rClose = findMatchingBrace(text, rBrace);
        if (rClose !== -1) {
          var refBody = text.slice(rBrace + 1, rClose);
          splitLinesSmart(refBody).forEach(function (l) {
            var r = parseRefExpression(l);
            if (r) refs.push(r);
          });
          i = rClose + 1;
          continue;
        }
      }

      var refLineMatch = rest.match(/^Ref\b[^:\n]*:\s*([^\n]+)/i);
      if (refLineMatch) {
        var parsedRef = parseRefExpression(refLineMatch[1]);
        if (parsedRef) refs.push(parsedRef);
        var eol = text.indexOf('\n', i);
        i = eol === -1 ? n : eol + 1;
        continue;
      }

      // Unknown line — advance safely to next newline
      var nextNl = text.indexOf('\n', i);
      i = nextNl === -1 ? n : nextNl + 1;
    }

    // Resolve aliases, table groups, enum types, and FK column flags
    tables.forEach(function (t) {
      t.group = tableToGroup[t.name] || null;
      t.columns.forEach(function (col) {
        if (enumMap[col.type]) col.isEnum = true;
      });
    });

    refs.forEach(function (r) {
      if (aliases[r.fromTable]) r.fromTable = aliases[r.fromTable];
      if (aliases[r.toTable]) r.toTable = aliases[r.toTable];
      // Mark FK column (on the "many" side for '>' / '<', or fromCol for '-')
      if (r.op === '<') {
        fkCols[r.toTable + '.' + r.toCol] = true;
      } else {
        fkCols[r.fromTable + '.' + r.fromCol] = true;
      }
    });

    tables.forEach(function (t) {
      t.columns.forEach(function (col) {
        if (fkCols[t.name + '.' + col.name]) col.isFk = true;
      });
    });

    return {
      project: project,
      enums: enums,
      enumMap: enumMap,
      tables: tables,
      tableMap: tableMap,
      tableGroups: tableGroups,
      refs: refs
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseDbml: parseDbml };
  }
  root.parseDbml = parseDbml;
})(typeof window !== 'undefined' ? window : globalThis);
