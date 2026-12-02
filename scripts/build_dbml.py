#!/usr/bin/env python3
"""
Concatena los módulos DBML individuales en el archivo maestro
docs/db-html/dbml/instituto.dbml (usado por la opción "Todo" del visor).

También copia los módulos individuales a docs/db-html/dbml/modulos/ para
que js/dbml-embed.js pueda servirlos por separado.

Fuente única de verdad: db/instituto/dbml/modulos/*.dbml

Uso:
    python3 scripts/build_dbml.py
"""
from __future__ import annotations

import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]

SRC_DIR = ROOT / "db/instituto/dbml/modulos"
DST_MASTER = ROOT / "docs/db-html/dbml/instituto.dbml"
DST_MOD_DIR = ROOT / "docs/db-html/dbml/modulos"

# Orden de concatenación (mismo orden numérico de los archivos)
MODULE_ORDER = [
    "00-enums.dbml",
    "01-seguridad.dbml",
    "02-curricular.dbml",
    "03-alumnos.dbml",
    "04-docentes.dbml",
    "05-cursadas.dbml",
    "06-examenes.dbml",
    "07-documentos.dbml",
]


def main() -> int:
    if not SRC_DIR.is_dir():
        print(f"!! falta {SRC_DIR.relative_to(ROOT)}")
        return 1

    DST_MASTER.parent.mkdir(parents=True, exist_ok=True)
    DST_MOD_DIR.mkdir(parents=True, exist_ok=True)

    partes = []
    for nombre in MODULE_ORDER:
        src = SRC_DIR / nombre
        if not src.is_file():
            print(f"!! falta {src.relative_to(ROOT)}")
            return 1
        contenido = src.read_text(encoding="utf-8")
        partes.append(f"// ============================================================================")
        partes.append(f"// MÓDULO: {nombre}")
        partes.append(f"// Fuente: db/instituto/dbml/modulos/{nombre}")
        partes.append(f"// ============================================================================")
        partes.append("")
        partes.append(contenido.rstrip())
        partes.append("")

        # Copia individual al sitio
        shutil.copyfile(src, DST_MOD_DIR / nombre)
        print(f"  → docs/db-html/dbml/modulos/{nombre}")

    maestro = "\n".join(partes) + "\n"

    # Sección de relaciones cruzadas entre módulos (solo para el maestro "Todo").
    # Estas FKs se dejaron como comentarios en cada módulo individual para evitar
    # advertencias de "tabla no definida" al renderizar el módulo aislado.
    maestro += "\n"
    maestro += "// ============================================================================\n"
    maestro += "// RELACIONES CRUZADAS ENTRE MÓDULOS\n"
    maestro += "// ============================================================================\n"
    maestro += "\n"
    maestro += "// Seguridad y Documentos\n"
    maestro += "Ref: plantilla_documento.cargada_por_usuario_id > usuario.id [delete: restrict, update: cascade]\n"
    maestro += "Ref: alumno.usuario_id - usuario.id [delete: restrict, update: cascade]\n"
    maestro += "Ref: docente.usuario_id - usuario.id [delete: restrict, update: cascade]\n"
    maestro += "\n"
    maestro += "// Alumnos y Carreras\n"
    maestro += "Ref: inscripcion_carrera.carrera_id > carrera.id [delete: restrict, update: cascade]\n"
    maestro += "\n"
    maestro += "// Docentes y Asignaciones\n"
    maestro += "Ref: asignacion_materia.materia_id > materia.id [delete: restrict, update: cascade]\n"
    maestro += "Ref: asignacion_materia.ciclo_lectivo_id > ciclo_lectivo.id [delete: restrict, update: cascade]\n"
    maestro += "\n"
    maestro += "// Cursadas, Asistencias y Parciales\n"
    maestro += "Ref: inscripcion_cursada.alumno_id > alumno.id [delete: restrict, update: cascade]\n"
    maestro += "Ref: inscripcion_cursada.materia_id > materia.id [delete: restrict, update: cascade]\n"
    maestro += "Ref: inscripcion_cursada.ciclo_lectivo_id > ciclo_lectivo.id [delete: restrict, update: cascade]\n"
    maestro += "\n"
    maestro += "// Mesas, Actas y Exámenes\n"
    maestro += "Ref: mesa_examen.materia_id > materia.id [delete: restrict, update: cascade]\n"
    maestro += "Ref: mesa_examen.ciclo_lectivo_id > ciclo_lectivo.id [delete: restrict, update: cascade]\n"
    maestro += "Ref: mesa_examen.docente_titular_id > docente.id [delete: restrict, update: cascade]\n"
    maestro += "Ref: mesa_examen.docente_observador_id > docente.id [delete: restrict, update: cascade]\n"
    maestro += "Ref: inscripcion_examen.alumno_id > alumno.id [delete: restrict, update: cascade]\n"

    actual = DST_MASTER.read_text(encoding="utf-8") if DST_MASTER.exists() else None
    if actual != maestro:
        DST_MASTER.write_text(maestro, encoding="utf-8")
        print(f"  → {DST_MASTER.relative_to(ROOT)}  ({len(maestro):,} bytes)")
    else:
        print(f"  = {DST_MASTER.relative_to(ROOT)}  sin cambios")

    print("Listo: módulos DBML construidos.")
    return 0


if __name__ == "__main__":
    sys.exit(main())