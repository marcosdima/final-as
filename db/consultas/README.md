# Consultas SQL de demostración — ISFT 189

Scripts autocontenidos para ejecutar contra la base `isft189` del contenedor
`tpi-isft189`. Los ocho primeros son los que muestra la presentación
(`docs/db-html`, vista **Consultas**); los siguientes agregan controles,
reportes y la prueba de automatización.

Todos los archivos hacen `SET search_path TO instituto, public;` y terminan en
punto y coma, así que se pueden abrir y ejecutar como script completo en
DBeaver, pgAdmin o `psql`.

## Requisitos

- Base creada y cargada con `01_ddl.sql`, `02_dml.sql`,
  `03_trigger_procedure_log.sql` y `04_carga_alumnos.sql`.
- Contenedor `tpi-isft189` en ejecución (puerto host `55432`).

## Ejecución con Docker

```bash
docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off \
  < db/consultas/01_estructura_curricular.sql
```

Para ejecutar todas de una vez (PowerShell, desde la raíz del repo):

```powershell
Get-ChildItem db\consultas\*.sql | Sort-Object Name | ForEach-Object {
  Write-Host "== $($_.Name)" -ForegroundColor Cyan
  cmd /c "docker exec -i tpi-isft189 psql -U tpi -d isft189 -P pager=off -v ON_ERROR_STOP=1 < `"$($_.FullName)`""
}
```

## Consultas de la presentación (Q1–Q8)

| Archivo | Consulta | Qué resuelve |
|---|---|---|
| [`01_estructura_curricular.sql`](01_estructura_curricular.sql) | Q1 · INNER JOIN | Carreras, planes vigentes, materias, año y carga horaria. |
| [`02_mesas_y_postulantes.sql`](02_mesas_y_postulantes.sql) | Q2 · LEFT JOIN | Mesas de examen con sus postulantes, incluidas las mesas sin inscriptos. |
| [`03_asignacion_catedras.sql`](03_asignacion_catedras.sql) | Q3 · Múltiples JOIN | Materias con docente titular, observador y suplente; muestra `VACANTE / SIN DOCENTE` cuando falta cobertura. |
| [`04_division_relacional.sql`](04_division_relacional.sql) | Q4 · División relacional | Alumnos que regularizaron **todas** las materias de 1.º año de su plan (`NOT EXISTS` anidado). |
| [`05_busqueda_semantica_hnsw.sql`](05_busqueda_semantica_hnsw.sql) | Q5 · Índice HNSW | Búsqueda vectorial por similitud coseno (`<=>`) sobre `isft189.documentos_vectoriales`. |
| [`06_cronograma_mesas.sql`](06_cronograma_mesas.sql) | Q6 · GROUP BY / HAVING | Cronograma de mesas con cantidad de inscriptos por materia y fecha. |
| [`07_acta_oficial.sql`](07_acta_oficial.sql) | Q7 · Acta oficial | Acta de examen con número, estado, materia, alumno y nota final. |
| [`08_historia_academica.sql`](08_historia_academica.sql) | Q8 · Función de ventana | Analítico del alumno 1001 con promedio histórico (`AVG(...) OVER`). La fecha de aprobación sale de `mesa_examen.fecha`. |

## Consultas adicionales

| Archivo | Qué resuelve |
|---|---|
| [`09_ranking_promedios.sql`](09_ranking_promedios.sql) | Ranking de alumnos por promedio de finales aprobados, con `RANK()`. |
| [`10_asistencia_bajo_umbral.sql`](10_asistencia_bajo_umbral.sql) | Cursadas con presentismo inferior al 75 % (`FILTER (WHERE ...)` + `HAVING`). |
| [`11_finales_pendientes.sql`](11_finales_pendientes.sql) | Alumnos inscriptos en actas abiertas que todavía no tienen nota cargada. |
| [`12_cursadas_sin_correlatividad.sql`](12_cursadas_sin_correlatividad.sql) | Control: cursadas cuyo requisito `PARA_CURSAR` no está regularizado. En la carga demo devuelve 1 caso real (Castro, Mateo). |
| [`13_control_integridad.sql`](13_control_integridad.sql) | Ocho verificaciones de coherencia (actas, mesas, notas, asistencias). Todas deben dar `0`. |

## Carga de notas (demo en vivo)

| Archivo | Qué hace |
|---|---|
| [`15_cargar_nota_base_datos.sql`](15_cargar_nota_base_datos.sql) | Dos `UPDATE` (Marcos, legajo 1001, y Nahuel, legajo 1002) sobre la mesa 11 de Base de Datos 2026 y un `CALL sp_cerrar_acta(11)`. Solo hay que cambiar `8.00` y `9.00` por las notas reales. El trigger registra el cambio solo. |
| [`16_ver_nota_base_datos.sql`](16_ver_nota_base_datos.sql) | Solo lectura: notas con su resultado y los últimos cinco eventos de auditoría. |

## Automatización

| Archivo | Qué resuelve |
|---|---|
| [`14_automatizacion_trigger_procedure.sql`](14_automatizacion_trigger_procedure.sql) | Demuestra el trigger `trg_log_nota_final` y el procedure `sp_cerrar_acta` paso a paso sobre el acta 13: estado inicial → `UPDATE` de nota → cierre → segundo cierre (idempotente, `WARN`) → bitácora de eventos. Corre dentro de `BEGIN … ROLLBACK`, así que **no deja cambios**; para conservarlos, reemplazá el `ROLLBACK` final por `COMMIT`. |

Salida esperada de la prueba (los ids del log dependen de la secuencia):

```
TRAS UPDATE | 22 | 8.00
NOTICE:  Acta 13 (N° 513) cerrada: 1 inscriptos, 1 con nota final.
NOTICE:  El acta 13 (N° 513) ya estaba cerrada; no se modificó.
```

y tres eventos nuevos:

| nivel | origen | mensaje |
|---|---|---|
| `INFO` | `trg_nota_final` | `Nota final modificada` (anterior `null` → nueva `8.00`) |
| `INFO` | `sp_cerrar_acta` | `Acta cerrada` (`inscriptos: 1`, `con_nota: 1`) |
| `WARN` | `sp_cerrar_acta` | `Intento de cerrar un acta ya cerrada` |

Si en cambio se reemplaza el `ROLLBACK` por `COMMIT`, el acta 13 queda cerrada
de verdad. Para repetir la demo desde cero hay que restaurar el backup o elegir
otra mesa con acta `ABIERTA` (por ejemplo, alguna de las que lista
`11_finales_pendientes.sql`).

| nivel | origen | mensaje |
|---|---|---|
| `INFO` | `trg_nota_final` | `Nota final modificada` (anterior `null` → nueva `8.00`) |
| `INFO` | `sp_cerrar_acta` | `Acta cerrada` (`inscriptos: 1`, `con_nota: 1`) |
| `WARN` | `sp_cerrar_acta` | `Intento de cerrar un acta ya cerrada` |
