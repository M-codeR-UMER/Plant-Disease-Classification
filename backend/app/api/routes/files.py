"""Document & slide upload, listing, and native desktop opening routes."""

from __future__ import annotations

import json
import os
from pathlib import Path
import re
import subprocess
import sys
from typing import Any, Dict, List
import uuid

from fastapi import APIRouter, File, HTTPException, Request, UploadFile

router = APIRouter(prefix="/api/files", tags=["Files"])

DOCUMENT_EXTENSIONS = {".pdf", ".doc", ".docx", ".txt", ".md", ".csv", ".xlsx"}
SLIDE_EXTENSIONS = {".ppt", ".pptx"}
ALLOWED_FILE_EXTENSIONS = DOCUMENT_EXTENSIONS | SLIDE_EXTENSIONS
MANIFEST_NAME = "_manifest.json"


def _load_manifest(uploads_dir: Path) -> Dict[str, Dict[str, Any]]:
    manifest_path = uploads_dir / MANIFEST_NAME
    if not manifest_path.exists():
        return {}
    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _save_manifest(uploads_dir: Path, manifest: Dict[str, Dict[str, Any]]) -> None:
    uploads_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = uploads_dir / MANIFEST_NAME
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")


def _classify_file_type(ext: str) -> str:
    return "slide" if ext.lower() in SLIDE_EXTENSIONS else "document"


def _sanitize_stem(filename: str) -> str:
    stem = Path(filename).stem
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", stem).strip("._-")
    return cleaned[:64] or "file"


def _resolve_safe_upload_path(uploads_dir: Path, saved_as: str) -> Path:
    if not saved_as or "/" in saved_as or "\\" in saved_as or saved_as == MANIFEST_NAME:
        raise HTTPException(status_code=400, detail="Invalid filename.")
    base = uploads_dir.resolve()
    target = (uploads_dir / saved_as).resolve()
    if not target.is_relative_to(base) or target == base:
        raise HTTPException(status_code=400, detail="Invalid file path.")
    if not target.exists() or not target.is_file():
        raise HTTPException(status_code=404, detail="Uploaded file not found.")
    return target


@router.post("/upload")
async def upload_document_or_slide(
    request: Request,
    file: UploadFile = File(...),
):
    """Upload a document or presentation slide to persistent local storage."""
    settings = request.app.state.settings
    uploads_dir: Path = settings.uploads_dir
    uploads_dir.mkdir(parents=True, exist_ok=True)

    original_name = Path(file.filename or "document").name
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_FILE_EXTENSIONS:
        supported = ", ".join(sorted(ALLOWED_FILE_EXTENSIONS))
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {supported}",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    file_id = uuid.uuid4().hex[:12]
    safe_stem = _sanitize_stem(original_name)
    saved_as = f"{file_id}_{safe_stem}{ext}"
    dest_path = uploads_dir / saved_as
    dest_path.write_bytes(content)

    file_type = _classify_file_type(ext)
    record = {
        "id": file_id,
        "original_name": original_name,
        "saved_as": saved_as,
        "file_type": file_type,
        "url": f"/uploads/{saved_as}",
        "local_path": str(dest_path.resolve()),
        "size_bytes": len(content),
    }

    manifest = _load_manifest(uploads_dir)
    manifest[saved_as] = record
    _save_manifest(uploads_dir, manifest)

    return record


@router.get("")
async def list_uploaded_files(request: Request) -> Dict[str, Any]:
    """List all uploaded documents and slides with direct /uploads/ URLs."""
    settings = request.app.state.settings
    uploads_dir: Path = settings.uploads_dir
    uploads_dir.mkdir(parents=True, exist_ok=True)

    manifest = _load_manifest(uploads_dir)
    items: List[Dict[str, Any]] = []

    for entry in sorted(
        uploads_dir.iterdir(),
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    ):
        if not entry.is_file() or entry.name == MANIFEST_NAME:
            continue
        ext = entry.suffix.lower()
        if ext not in ALLOWED_FILE_EXTENSIONS:
            continue

        saved_as = entry.name
        if saved_as in manifest:
            item = dict(manifest[saved_as])
            item["url"] = f"/uploads/{saved_as}"
            item["local_path"] = str(entry.resolve())
            item["size_bytes"] = entry.stat().st_size
        else:
            item = {
                "id": saved_as.split("_", 1)[0],
                "original_name": saved_as,
                "saved_as": saved_as,
                "file_type": _classify_file_type(ext),
                "url": f"/uploads/{saved_as}",
                "local_path": str(entry.resolve()),
                "size_bytes": entry.stat().st_size,
            }
        items.append(item)

    return {
        "count": len(items),
        "open_local_enabled": not settings.is_production,
        "files": items,
    }


@router.post("/open-local/{saved_as}")
async def open_file_in_desktop_app(saved_as: str, request: Request) -> Dict[str, str]:
    """Open an uploaded file in the host's native desktop application (local dev only)."""
    settings = request.app.state.settings
    if settings.is_production:
        raise HTTPException(
            status_code=403,
            detail="Opening local desktop applications is disabled in production.",
        )

    target = _resolve_safe_upload_path(settings.uploads_dir, saved_as)

    try:
        if sys.platform.startswith("win"):
            os.startfile(str(target))  # type: ignore[attr-defined]
        elif sys.platform == "darwin":
            subprocess.Popen(["open", str(target)])
        else:
            subprocess.Popen(["xdg-open", str(target)])
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Could not launch desktop application: {exc}",
        ) from exc

    return {
        "status": "opened",
        "saved_as": saved_as,
        "local_path": str(target),
    }
