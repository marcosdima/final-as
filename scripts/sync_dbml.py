#!/usr/bin/env python3
"""
Sincroniza los .dbml del repositorio dentro de docs/db-html/dbml/.

Fuente única de verdad:
  db/instituto/modelo.dbml  →  docs/db-html/dbml/instituto.dbml  (maestro completo, opción "Todo")
  db/bot/modelo.dbml        →  docs/db-html/dbml/bot.dbml
Los módulos divididos en docs/db-html/dbml/modulos/ se editan a mano y se
copian a db/instituto/dbml/modulos/ como respaldo.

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
    (ROOT / "db/instituto/modelo.dbdiagram", ROOT / "docs/db-html/dbml/instituto.dbdiagram"),
    (ROOT / "db/bot/modelo.dbml", ROOT / "docs/db-html/dbml/bot.dbml"),
]

MOD_SRC = ROOT / "docs/db-html/dbml/modulos"
MOD_DST = ROOT / "db/instituto/dbml/modulos"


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

    # Respaldar módulos individuales (.dbml y .dbdiagram) en db/instituto/dbml/modulos/
    if MOD_SRC.is_dir():
        MOD_DST.mkdir(parents=True, exist_ok=True)
        for pattern in ("*.dbml", "*.dbdiagram"):
            for f in sorted(MOD_SRC.glob(pattern)):
                dst = MOD_DST / f.name
                contenido = f.read_bytes()
                actual = dst.read_bytes() if dst.exists() else None
                if actual != contenido:
                    shutil.copyfile(f, dst)
                    print(f"  → db/instituto/dbml/modulos/{f.name}")
                    changed += 1

    print(f"Listo: {changed} archivo(s) actualizado(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
