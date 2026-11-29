"""Generate academic DOCX report and PPTX presentation from project artifacts."""

from __future__ import annotations

from pathlib import Path
import re

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from pptx import Presentation
from pptx.dml.color import RGBColor as PptxRGB
from pptx.util import Inches as PptxInches, Pt as PptxPt

REPO_ROOT = Path(__file__).resolve().parents[1]
REPORT_MD = REPO_ROOT / "docs" / "PlantCare_AI_Technical_Report.md"
REPORT_DOCX = REPO_ROOT / "docs" / "PlantCare_AI_Technical_Report.docx"
SLIDES_PPTX = REPO_ROOT / "docs" / "PlantCare_AI_Presentation.pptx"
FIGURES_DIR = REPO_ROOT / "results" / "figures"

BLACK = RGBColor(0, 0, 0)
PPTX_BLACK = PptxRGB(0, 0, 0)
PPTX_MUTED = PptxRGB(60, 60, 60)
PPTX_ACCENT = PptxRGB(22, 101, 52)


def style_run(run, size_pt: int = 12, bold: bool = False, italic: bool = False) -> None:
    run.font.name = "Times New Roman"
    run.font.size = Pt(size_pt)
    run.font.color.rgb = BLACK
    run.bold = bold
    run.italic = italic


def add_formatted_paragraph(doc: Document, text: str, size_pt: int = 12, style: str | None = None):
    p = doc.add_paragraph(style=style)
    # Split on **bold** and `code` and *italic*
    tokens = re.split(r"(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)", text)
    for tok in tokens:
        if not tok:
            continue
        if tok.startswith("**") and tok.endswith("**"):
            r = p.add_run(tok[2:-2])
            style_run(r, size_pt=size_pt, bold=True)
        elif tok.startswith("`") and tok.endswith("`"):
            r = p.add_run(tok[1:-1])
            style_run(r, size_pt=size_pt)
        elif tok.startswith("*") and tok.endswith("*"):
            r = p.add_run(tok[1:-1])
            style_run(r, size_pt=size_pt, italic=True)
        else:
            r = p.add_run(tok)
            style_run(r, size_pt=size_pt)
    return p


def build_docx() -> None:
    doc = Document()
    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Times New Roman"
    normal_style.font.size = Pt(12)
    normal_style.font.color.rgb = BLACK

    lines = REPORT_MD.read_text(encoding="utf-8").splitlines()
    i = 0
    embedded_figures = [
        ("accuracy_curve.png", "Figure 1: Training vs Validation Accuracy"),
        ("loss_curve.png", "Figure 2: Training vs Validation Loss"),
        ("overall_performance_summary.png", "Figure 3: Overall Validation Performance Summary"),
        ("confusion_matrix.png", "Figure 4: 38-Class Normalized Confusion Matrix"),
        ("correct_incorrect_examples.png", "Figure 5: Correct and Misclassified Validation Examples"),
        ("sample_predictions.png", "Figure 6: Sample Inference Predictions on Test Images"),
    ]
    figures_inserted = False

    while i < len(lines):
        line = lines[i].rstrip()
        if not line or line == "---":
            i += 1
            continue

        if line.startswith("# "):
            p = doc.add_heading(level=1)
            r = p.add_run(line[2:].strip())
            style_run(r, size_pt=16, bold=True)
            i += 1
            continue

        if line.startswith("## "):
            heading_text = line[3:].strip()
            p = doc.add_heading(level=2)
            r = p.add_run(heading_text)
            style_run(r, size_pt=14, bold=True)
            i += 1
            continue

        if line.startswith("|"):
            table_lines = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                table_lines.append(lines[i].strip())
                i += 1
            rows = []
            for idx, tline in enumerate(table_lines):
                if idx == 1 and set(tline.replace("|", "").replace(":", "").replace("-", "").strip()) == set():
                    continue
                cells = [c.strip() for c in tline.strip("|").split("|")]
                rows.append(cells)
            if rows:
                table = doc.add_table(rows=len(rows), cols=len(rows[0]))
                table.style = "Table Grid"
                for r_idx, row_vals in enumerate(rows):
                    for c_idx, val in enumerate(row_vals):
                        cell_p = table.cell(r_idx, c_idx).paragraphs[0]
                        clean_val = val.replace("`", "")
                        run = cell_p.add_run(clean_val)
                        style_run(run, size_pt=12, bold=(r_idx == 0))
            continue

        if line.startswith("$$") and line.endswith("$$"):
            p = doc.add_paragraph()
            r = p.add_run(line.strip("$").strip())
            style_run(r, size_pt=12, italic=True)
            i += 1
            continue

        if line.startswith("- "):
            add_formatted_paragraph(doc, line[2:].strip(), size_pt=12, style="List Bullet")
            i += 1
            continue

        if re.match(r"^\d+\.\s+", line):
            clean = re.sub(r"^\d+\.\s+", "", line)
            add_formatted_paragraph(doc, clean, size_pt=12, style="List Number")
            i += 1
            if (
                not figures_inserted
                and "correct_incorrect_examples.png" in line
            ):
                figures_inserted = True
                for fname, caption in embedded_figures:
                    fpath = FIGURES_DIR / fname
                    if fpath.exists():
                        img_p = doc.add_paragraph()
                        img_p.add_run().add_picture(str(fpath), width=Inches(5.8))
                        cap_p = doc.add_paragraph()
                        cap_r = cap_p.add_run(caption)
                        style_run(cap_r, size_pt=12, italic=True)
            continue

        add_formatted_paragraph(doc, line, size_pt=12)
        i += 1

    doc.save(str(REPORT_DOCX))
    print(f"Saved DOCX: {REPORT_DOCX}")


def set_slide_title(slide, title_text: str) -> None:
    title = slide.shapes.title
    title.text = title_text
    for p in title.text_frame.paragraphs:
        for r in p.runs:
            r.font.name = "Times New Roman"
            r.font.size = PptxPt(26)
            r.font.bold = True
            r.font.color.rgb = PPTX_BLACK


def add_bullets(slide, items: list[str], left: float = 0.6, top: float = 1.4, width: float = 12.1, height: float = 5.4, font_size: int = 18) -> None:
    box = slide.shapes.add_textbox(PptxInches(left), PptxInches(top), PptxInches(width), PptxInches(height))
    tf = box.text_frame
    tf.word_wrap = True
    for idx, item in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = PptxPt(10)
        r = p.add_run()
        r.text = f"• {item}"
        r.font.name = "Times New Roman"
        r.font.size = PptxPt(font_size)
        r.font.color.rgb = PPTX_BLACK


def build_pptx() -> None:
    prs = Presentation()
    prs.slide_width = PptxInches(13.333)
    prs.slide_height = PptxInches(7.5)

    # Slide 1: Title
    s1 = prs.slides.add_slide(prs.slide_layouts[0])
    s1.shapes.title.text = "Plant Disease Detection Using a Custom CNN From Scratch"
    for p in s1.shapes.title.text_frame.paragraphs:
        for r in p.runs:
            r.font.name = "Times New Roman"
            r.font.size = PptxPt(34)
            r.font.bold = True
            r.font.color.rgb = PPTX_BLACK
    sub = s1.placeholders[1]
    sub.text = (
        "PlantCare AI: End-to-End PyTorch Training, FastAPI Inference, and React Deployment\n\n"
        "Full Name: Muhammad Alber\n"
        "Student ID: su92-bscsm-f23-353\n"
        "Section: BSCS-6A"
    )
    for p in sub.text_frame.paragraphs:
        for r in p.runs:
            r.font.name = "Times New Roman"
            r.font.size = PptxPt(18)
            r.font.color.rgb = PPTX_MUTED

    # Slide 2: Problem & Objectives
    s2 = prs.slides.add_slide(prs.slide_layouts[5])
    set_slide_title(s2, "Problem Statement & Project Objectives")
    add_bullets(s2, [
        "Manual leaf inspection is slow, subjective, and difficult to scale across agricultural fields.",
        "Many existing solutions wrap heavy pretrained backbones without transparent from-scratch design.",
        "Objective 1: Audit 87,867 RGB images across 38 crop disease and healthy leaf categories.",
        "Objective 2: Design PlantDiseaseCNN from scratch in PyTorch with random Kaiming initialization.",
        "Objective 3: Train reproducibly on Kaggle GPU with AMP, AdamW, LR scheduling, and early stopping.",
        "Objective 4: Deploy a production-oriented FastAPI backend (Render) and React frontend (Vercel).",
    ])

    # Slide 3: Dataset & Audit
    s3 = prs.slides.add_slide(prs.slide_layouts[5])
    set_slide_title(s3, "Dataset Overview & Split Overlap Audit")
    add_bullets(s3, [
        "Source: New Plant Diseases Dataset (Kaggle) derived from PlantVillage via offline augmentation.",
        "Training split: 70,295 RGB JPG images (256x256) across 38 classes (1,642 to 2,022 per class).",
        "Validation split: 17,572 RGB JPG images across the exact same 38 sorted classes.",
        "Unlabeled test folder: 33 JPG images reserved strictly for qualitative inference demos.",
        "Zero corrupted or empty images found across all 87,867 training and validation files.",
        "Split audit finding: 8,686 of 14,276 unique validation source IDs (60.84%) share a source leaf UUID with train augmentations (documented limitation).",
    ])

    # Slide 4: Custom CNN Architecture
    s4 = prs.slides.add_slide(prs.slide_layouts[5])
    set_slide_title(s4, "Custom Architecture: PlantDiseaseCNN (From Scratch)")
    add_bullets(s4, [
        "Strictly fundamental PyTorch layers only: Conv2d, BatchNorm2d, ReLU, MaxPool2d, AdaptiveAvgPool2d, Dropout, Linear.",
        "Zero pretrained weights, zero transfer learning, and zero torchvision/timm model imports.",
        "Total trainable parameters: 2,167,046 (compact ~8.30 MB checkpoint for fast CPU inference).",
        "5 convolutional blocks: 3 -> 32 -> 64 -> 128 -> 256 -> 384 channels with 3x3 kernels and 2x2 MaxPool.",
        "Global AdaptiveAvgPool2d((1, 1)) reduces (B, 384, 5, 5) to (B, 384), preventing FC parameter bloat.",
        "Classification head: Dropout(0.35) -> Linear(384, 256) -> ReLU -> Dropout(0.25) -> Linear(256, 38).",
    ])

    # Slide 5: Training Configuration
    s5 = prs.slides.add_slide(prs.slide_layouts[5])
    set_slide_title(s5, "Kaggle GPU Training Methodology")
    add_bullets(s5, [
        "Input resolution: 160x160 RGB normalized with mean=(0.5, 0.5, 0.5) and std=(0.5, 0.5, 0.5).",
        "Training-only augmentations: RandomHorizontalFlip, RandomVerticalFlip, RandomRotation(15), ColorJitter.",
        "Deterministic validation/inference transform shared identically across Kaggle and FastAPI.",
        "Optimizer: AdamW (lr=1e-3, weight_decay=1e-4) with CrossEntropyLoss and AMP mixed precision.",
        "Scheduler: ReduceLROnPlateau halved LR from 1e-3 to 5e-4 at Epoch 13 after plateauing.",
        "Resumable checkpointing saved model, optimizer, scheduler, and scaler states every epoch.",
    ])

    # Slide 6: Training Curves
    s6 = prs.slides.add_slide(prs.slide_layouts[5])
    set_slide_title(s6, "Training & Validation Curves (20 Epochs)")
    acc_fig = FIGURES_DIR / "accuracy_curve.png"
    loss_fig = FIGURES_DIR / "loss_curve.png"
    if acc_fig.exists():
        s6.shapes.add_picture(str(acc_fig), PptxInches(0.4), PptxInches(1.5), width=PptxInches(6.1))
    if loss_fig.exists():
        s6.shapes.add_picture(str(loss_fig), PptxInches(6.8), PptxInches(1.5), width=PptxInches(6.1))

    # Slide 7: Evaluation Metrics
    s7 = prs.slides.add_slide(prs.slide_layouts[5])
    set_slide_title(s7, "Validation Evaluation Results (17,572 Images)")
    add_bullets(s7, [
        "Best Checkpoint: Epoch 19 (val_loss = 0.012469).",
        "Validation Accuracy: 99.61% (0.996130).",
        "Macro Precision: 99.62% | Macro Recall: 99.61% | Macro F1: 99.61%.",
        "Weighted F1 Score: 99.61% across all 38 plant disease categories.",
    ], left=0.5, top=1.4, width=5.5, height=5.2, font_size=17)
    perf_fig = FIGURES_DIR / "overall_performance_summary.png"
    if perf_fig.exists():
        s7.shapes.add_picture(str(perf_fig), PptxInches(6.2), PptxInches(1.5), width=PptxInches(6.6))

    # Slide 8: Confusion Matrix & Sample Predictions
    s8 = prs.slides.add_slide(prs.slide_layouts[5])
    set_slide_title(s8, "Confusion Matrix & Sample Test Predictions")
    cm_fig = FIGURES_DIR / "confusion_matrix.png"
    sp_fig = FIGURES_DIR / "sample_predictions.png"
    if cm_fig.exists():
        s8.shapes.add_picture(str(cm_fig), PptxInches(0.4), PptxInches(1.4), width=PptxInches(6.1))
    if sp_fig.exists():
        s8.shapes.add_picture(str(sp_fig), PptxInches(6.7), PptxInches(1.4), width=PptxInches(6.2))

    # Slide 9: Full-Stack Deployment
    s9 = prs.slides.add_slide(prs.slide_layouts[5])
    set_slide_title(s9, "Production Full-Stack Architecture")
    add_bullets(s9, [
        "Model Weights: Hosted on GitHub Releases (best_model.pth, 8.30 MB) and downloaded on startup via MODEL_DOWNLOAD_URL.",
        "FastAPI Backend (Render): /health, /api/model-info, /api/predict (Top-3 + latency), /api/results, /api/results/figures.",
        "Live local verification passed: AppleCedarRust1.JPG predicted at 100.00% confidence in ~87 ms.",
        "React + TypeScript + Tailwind Frontend (Vercel): 5-page PlantCare AI web app with live inference and figure gallery.",
        "GitHub Actions keep-alive workflow pings /health every 14 minutes to minimize Render cold starts.",
    ])

    # Slide 10: Limitations & Conclusion
    s10 = prs.slides.add_slide(prs.slide_layouts[5])
    set_slide_title(s10, "Limitations, Future Work & Conclusion")
    add_bullets(s10, [
        "Limitation 1: 60.84% source-leaf UUID overlap from Kaggle offline augmentation inflates validation accuracy.",
        "Limitation 2: PlantVillage uniform studio backgrounds differ from noisy in-field agricultural photos.",
        "Future Work: Re-split raw PlantVillage by source leaf ID, add field datasets (PlantDoc), and integrate Grad-CAM.",
        "Conclusion: A 2.17M-parameter custom CNN trained from scratch achieves 99.61% accuracy and runs fast on CPU.",
    ])

    prs.save(str(SLIDES_PPTX))
    print(f"Saved PPTX: {SLIDES_PPTX}")


if __name__ == "__main__":
    build_docx()
    build_pptx()
