"""Validate JSON schema, cell structure, and Python AST syntax of kaggle_nb_v2 notebook."""

from __future__ import annotations

import ast
import json
from pathlib import Path

NB_PATH = Path("kaggle_nb_v2/plant-disease-classification-v2.ipynb")
META_PATH = Path("kaggle_nb_v2/kernel-metadata.json")


def verify_notebook() -> None:
    meta = json.loads(META_PATH.read_text(encoding="utf-8"))
    assert meta.get("code_file") == "plant-disease-classification-v2.ipynb"
    assert len(meta.get("dataset_sources", [])) >= 4, (
        f"Expected >=4 attached Kaggle datasets in {META_PATH}, found {meta.get('dataset_sources')}"
    )

    payload = json.loads(NB_PATH.read_text(encoding="utf-8"))
    assert payload.get("nbformat") == 4
    cells = payload.get("cells", [])
    assert len(cells) >= 16, f"Expected >=16 cells, found {len(cells)}"

    code_cells = 0
    for idx, cell in enumerate(cells):
        if cell.get("cell_type") == "code":
            code_cells += 1
            src = "".join(cell.get("source", []))
            try:
                ast.parse(src, filename=f"{NB_PATH}:cell_{idx}")
            except SyntaxError as exc:
                raise AssertionError(f"Syntax error in cell {idx} ({cell.get('id')}): {exc}") from exc

    print(
        f"Verified {NB_PATH}: {len(cells)} total cells ({code_cells} AST-validated code cells), "
        f"nbformat={payload['nbformat']}.{payload['nbformat_minor']}"
    )


if __name__ == "__main__":
    verify_notebook()
