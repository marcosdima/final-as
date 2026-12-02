#!/usr/bin/env python3
"""
Sincroniza los .dbml del repositorio dentro de docs/db-html/dbml/ para que
js/dbml-embed.js pueda armar el enlace de dbdiagram.io (pestaña «Modelo DBML»).

Fuente única de verdad: db/instituto/modelo.dbml  →  docs/db-html/dbml/instituto.dbml

Uso:
    python3 scripts/sync_dbml.py

Ejecutar cada vez que cambie el modelo.
"""
from __future__ import annotations

import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]

PAIRS = [
    (ROOT / "db/instituto/modelo.dbml", ROOT / "docs/db-html/dbml/instituto.dbml"),
    (ROOT / "db/bot/modelo.dbml", ROOT / "docs/db-html/dbml/bot.dbml"),
]


def main() -> int:
    changed = 0
    for src, dst in PAIRS:
        if not src.is_file():
            print(f"  !! falta {src.relative_to(ROOT)}")
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        contenido = src.read_bytes()
        actual = dst.read_bytes() if dst.exists() else None
        if actual != contenido:
            shutil.copyfile(src, dst)
            print(f"  → {dst.relative_to(ROOT)}  ({len(contenido):,} bytes)")
            changed += 1
        else:
            print(f"  = {dst.relative_to(ROOT)}  sin cambios")
    print(f"Listo: {changed} archivo(s) actualizado(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
