# Documento interactivo — mapa de archivos

`index.html` es un **shell sin build**: encabezado, pestañas, el `<section>` de cada
vista (vacío) y el drawer. El contenido, los estilos y la lógica viven en archivos
sueltos para que se pueda trabajar en paralelo sin pisarse.

## Cómo servirlo

Necesita HTTP (el `fetch` de los partials no corre en `file://`):

```
levantar.bat                      → http://127.0.0.1:8899/  (sirve docs/)
python3 -m http.server 8898        → desde docs/db-html
```

Si se abre con doble clic, cada vista muestra un aviso con estas instrucciones.

## Estructura

```
index.html          shell: head, header/nav, 7 <section> vacíos, drawer, <link> y <script>
views/*.html        contenido de cada vista (inyectado por js/loader.js con fetch)
css/*.css           un archivo por bloque del <style> original, en el MISMO orden de cascada
js/*.js             un archivo por bloque del <script> original, en el MISMO orden de ejecución
dbml/*.dbml         copias de los .dbml del repo (las lee js/dbml-embed.js)
```

### `views/` — qué archivo tocar

| Archivo | Vista |
|---|---|
| `views/expo.html` | Exposición (recorrido de 5 pantallas) |
| `views/dashboard.html` | Dashboard General |
| `views/dictionary.html` | Diccionario de Datos |
| `views/rag.html` | Arquitectura RAG |
| `views/validation.html` | Consultas SQL & Álgebra (Q1–Q8 + matriz FK) |
| `views/automation.html` | Automatización SQL |
| `views/dbml.html` | Modelo DBML (iframe de dbdiagram.io) |

### `css/` — orden de carga (no reordenar)

`base` → `dashboard` → `dictionary` → `rag` → `queries` → `expo` → `er-map` →
`fk-matrix` → `toast` → `automation` → `dbml` → `unified`

`unified.css` (unificación de estilo entre vistas) va **último** a propósito.

### `js/` — orden de carga (no reordenar)

`loader` → `data` → `motion-engine` → `sql-highlight` → `app` → `dictionary` →
`expo` → `er-map` → `queries` → `dbml-embed`

- `js/data.js`: `TABLES_DATA`, `VALIDATION_QUERIES`, `FOREIGN_KEYS_MATRIX`
  (líneas muy largas; suele generarse, no editar a mano).
- `js/app.js`: estado (`AppState`), `switchView`, atajos, inicialización y toast.
  El arranque espera a `window.partialsReady` antes de renderizar.
- `js/loader.js`: único punto que conoce `views/`.
- `js/dbml-embed.js`: lee `dbml/instituto.dbml`, lo codifica en base64 y arma el
  enlace `https://dbdiagram.io/embed#c=…` del iframe de la vista Modelo DBML
  (formato oficial, sin cuenta ni API key). Si cambia el modelo, ejecutar
  `python3 scripts/sync_dbml.py` desde la raíz del repo para volver a copiarlo.

## Reglas

1. Un cambio de contenido de una vista = un solo archivo → sin conflictos.
2. Si se agrega una regla CSS nueva, va en el archivo de su vista; solo las
   reglas que aplican a varias vistas van en `unified.css`.
3. Las vistas se inicializan en `DOMContentLoaded` **después** de inyectar los
   partials: cualquier `render*()` nuevo se llama desde ahí, no al parsear.
