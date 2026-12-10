"""Version-aware evaluation results and visualization routes."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

from fastapi import APIRouter, HTTPException, Query, Request

from app.core.config import REPO_ROOT
from app.schemas.prediction import FigureItem, FiguresResponse, ResultsResponse

router = APIRouter(prefix="/api", tags=["Results"])

FIGURE_TITLES = {
    "accuracy_curve.png": "Training vs Validation Accuracy",
    "loss_curve.png": "Training vs Validation Loss",
    "confusion_matrix.png": "Confusion Matrix (38 Classes)",
    "classification_report_heatmap.png": "Classification Report Heatmap",
    "per_class_precision.png": "Per-Class Precision",
    "per_class_recall.png": "Per-Class Recall",
    "per_class_f1.png": "Per-Class F1 Score",
    "overall_performance_summary.png": "Overall Model Performance Summary",
    "sample_predictions.png": "Sample Predictions (Test Folder)",
    "correct_incorrect_examples.png": "Correct & Incorrect Validation Examples",
    "ood_score_distribution.png": "Held-Out Open-Set 3-Condition Decision Margin Distribution",
    "ood_roc_curve.png": "Held-Out Open-Set Unknown Leaf Detection ROC Curve",
}


def _read_json(path: Path) -> Dict[str, Any]:
    if not path.exists():
        return {}
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def _resolve_version_dirs(
    request: Request, version: Optional[str]
) -> Tuple[Path, Path, str]:
    """Return (results_dir, history_path, static_prefix) for v1.0.0, v2.0.0, or active default."""
    settings = request.app.state.settings
    norm = version.strip().lower() if version else ""
    if norm and not norm.startswith("v"):
        norm = f"v{norm}"

    if norm == "v1.0.0":
        return (
            REPO_ROOT / "results",
            REPO_ROOT / "artifacts" / "training_history.json",
            "/static/figures/v1.0.0",
        )

    if norm == "v2.0.0":
        v2_res = (
            REPO_ROOT / "results" / "v2.0.0"
            if (REPO_ROOT / "results" / "v2.0.0" / "metrics.json").is_file()
            else REPO_ROOT / "kaggle_output_v2" / "results"
        )
        v2_hist = (
            v2_res / "training_history.json"
            if (v2_res / "training_history.json").is_file()
            else REPO_ROOT / "kaggle_output_v2" / "artifacts" / "training_history.json"
        )
        return v2_res, v2_hist, "/static/figures/v2.0.0"

    return (
        settings.results_dir,
        settings.artifacts_dir / "training_history.json",
        "/static/figures",
    )


@router.get("/results", response_model=ResultsResponse)
async def get_results(
    request: Request,
    version: Optional[str] = Query(
        default=None,
        description="Optional model version (e.g. v1.0.0 or v2.0.0).",
    ),
) -> ResultsResponse:
    results_dir, history_path, _ = _resolve_version_dirs(request, version)

    metrics = _read_json(results_dir / "metrics.json")
    if not metrics:
        raise HTTPException(
            status_code=404,
            detail=f"Evaluation results not found for version '{version or 'default'}'.",
        )

    return ResultsResponse(
        metrics=metrics,
        training_history=_read_json(history_path),
        classification_report=_read_json(results_dir / "classification_report.json"),
        predictions=_read_json(results_dir / "predictions.json"),
        evaluation_summary=_read_json(results_dir / "evaluation_summary.json"),
    )


@router.get("/results/figures", response_model=FiguresResponse)
async def get_result_figures(
    request: Request,
    version: Optional[str] = Query(
        default=None,
        description="Optional model version (e.g. v1.0.0 or v2.0.0).",
    ),
) -> FiguresResponse:
    results_dir, _, static_prefix = _resolve_version_dirs(request, version)
    figures_dir = results_dir / "figures"
    if not figures_dir.exists():
        return FiguresResponse(count=0, figures=[])

    base_url = str(request.base_url).rstrip("/")
    items = []
    for path in sorted(figures_dir.glob("*.png")):
        items.append(
            FigureItem(
                filename=path.name,
                title=FIGURE_TITLES.get(path.name, path.stem.replace("_", " ").title()),
                url=f"{base_url}{static_prefix}/{path.name}",
            )
        )
    return FiguresResponse(count=len(items), figures=items)
