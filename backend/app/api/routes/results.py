"""Evaluation results and visualization routes."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict

from fastapi import APIRouter, HTTPException, Request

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


@router.get("/results", response_model=ResultsResponse)
async def get_results(request: Request) -> ResultsResponse:
    settings = request.app.state.settings
    results_dir = settings.results_dir
    artifacts_dir = settings.artifacts_dir

    metrics = _read_json(results_dir / "metrics.json")
    if not metrics:
        raise HTTPException(status_code=404, detail="Evaluation results not found.")

    return ResultsResponse(
        metrics=metrics,
        training_history=_read_json(artifacts_dir / "training_history.json"),
        classification_report=_read_json(results_dir / "classification_report.json"),
        predictions=_read_json(results_dir / "predictions.json"),
        evaluation_summary=_read_json(results_dir / "evaluation_summary.json"),
    )


@router.get("/results/figures", response_model=FiguresResponse)
async def get_result_figures(request: Request) -> FiguresResponse:
    settings = request.app.state.settings
    figures_dir = settings.results_dir / "figures"
    if not figures_dir.exists():
        return FiguresResponse(count=0, figures=[])

    base_url = str(request.base_url).rstrip("/")
    items = []
    for path in sorted(figures_dir.glob("*.png")):
        items.append(
            FigureItem(
                filename=path.name,
                title=FIGURE_TITLES.get(path.name, path.stem.replace("_", " ").title()),
                url=f"{base_url}/static/figures/{path.name}",
            )
        )
    return FiguresResponse(count=len(items), figures=items)
