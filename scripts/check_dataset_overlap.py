"""Investigate potential near-duplicates across train and valid splits.

The New Plant Diseases Dataset is built using offline augmentation of
PlantVillage images. This script checks UUID/stem overlap between train
and valid directories to quantify shared source images across splits.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

BASE_DIR = Path(
    ".dataset/New Plant Diseases Dataset(Augmented)/New Plant Diseases Dataset(Augmented)"
)
TRAIN_DIR = BASE_DIR / "train"
VALID_DIR = BASE_DIR / "valid"

UUID_PATTERN = re.compile(r"^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})")


def extract_source_id(filename: str) -> str:
    match = UUID_PATTERN.match(filename)
    if match:
        return match.group(1).lower()
    return Path(filename).stem.split("_")[0].lower()


def main() -> None:
    train_ids = set()
    valid_ids = set()
    train_count = 0
    valid_count = 0

    for p in TRAIN_DIR.rglob("*.JPG"):
        train_count += 1
        train_ids.add(extract_source_id(p.name))

    for p in VALID_DIR.rglob("*.JPG"):
        valid_count += 1
        valid_ids.add(extract_source_id(p.name))

    shared_ids = train_ids & valid_ids
    report = {
        "train_images": train_count,
        "valid_images": valid_count,
        "unique_train_source_ids": len(train_ids),
        "unique_valid_source_ids": len(valid_ids),
        "shared_source_ids_across_splits": len(shared_ids),
        "valid_overlap_ratio": round(len(shared_ids) / max(len(valid_ids), 1), 4),
    }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
