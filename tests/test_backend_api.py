"""End-to-end FastAPI backend verification against a live Uvicorn server."""

from __future__ import annotations

from pathlib import Path
import subprocess
import sys
import time

import requests

REPO_ROOT = Path(__file__).resolve().parents[1]
BASE_URL = "http://127.0.0.1:8765"


def wait_for_server(timeout_s: float = 90.0) -> None:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            r = requests.get(f"{BASE_URL}/health", timeout=2)
            if r.status_code == 200 and r.json().get("model_loaded"):
                return
        except requests.RequestException:
            pass
        time.sleep(0.5)
    raise RuntimeError("Uvicorn server did not become healthy within timeout.")


def main() -> None:
    test_img = REPO_ROOT / ".dataset" / "test" / "test" / "AppleCedarRust1.JPG"
    assert test_img.exists(), f"Test image missing: {test_img}"

    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--app-dir",
            str(REPO_ROOT / "backend"),
            "--host",
            "127.0.0.1",
            "--port",
            "8765",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )

    try:
        wait_for_server()

        r_root = requests.get(f"{BASE_URL}/", timeout=5)
        assert r_root.status_code == 200, r_root.text

        r_health = requests.get(f"{BASE_URL}/health", timeout=5)
        assert r_health.status_code == 200, r_health.text
        health = r_health.json()
        assert health["model_loaded"] is True, health
        assert health["num_classes"] == 38, health

        r_info = requests.get(f"{BASE_URL}/api/model-info", timeout=5)
        assert r_info.status_code == 200, r_info.text
        info = r_info.json()
        assert info["model_name"] == "PlantDiseaseCNN"
        assert info["pretrained"] is False
        assert info["num_classes"] == 38

        with test_img.open("rb") as f:
            r_pred = requests.post(
                f"{BASE_URL}/api/predict?include_masked=true",
                files={"file": ("AppleCedarRust1.JPG", f, "image/jpeg")},
                timeout=10,
            )
        assert r_pred.status_code == 200, r_pred.text
        pred = r_pred.json()
        assert pred["status"] == "accepted", pred
        assert pred["masked_leaf_base64"].startswith("data:image/jpeg;base64,"), pred
        assert len(pred["top_3"]) == 3
        print(
            f"Prediction for {test_img.name}: {pred['predicted_class']} "
            f"({pred['confidence']*100:.2f}% in {pred['inference_time_ms']} ms)"
        )

        if health.get("leaf_detector_loaded"):
            import io
            from PIL import Image

            non_leaf_buf = io.BytesIO()
            Image.new("RGB", (320, 320), color=(25, 40, 170)).save(non_leaf_buf, format="JPEG")
            r_non_leaf = requests.post(
                f"{BASE_URL}/api/predict",
                files={"file": ("non_leaf.jpg", non_leaf_buf.getvalue(), "image/jpeg")},
                timeout=15,
            )
            assert r_non_leaf.status_code == 200, r_non_leaf.text
            nl_json = r_non_leaf.json()
            assert nl_json["status"] == "not_a_leaf", nl_json
            assert nl_json["leaf_detected"] is False, nl_json
            print("Live FastAPI /api/predict non-leaf gate check passed (status=not_a_leaf)!")

        r_bad = requests.post(
            f"{BASE_URL}/api/predict",
            files={"file": ("corrupt.jpg", b"not-a-real-image", "image/jpeg")},
            timeout=5,
        )
        assert r_bad.status_code == 400, r_bad.text

        r_ext = requests.post(
            f"{BASE_URL}/api/predict",
            files={"file": ("notes.txt", b"hello", "text/plain")},
            timeout=5,
        )
        assert r_ext.status_code == 400, r_ext.text

        r_res = requests.get(f"{BASE_URL}/api/results", timeout=5)
        assert r_res.status_code == 200, r_res.text
        assert r_res.json()["metrics"]["accuracy"] > 0.99

        r_fig = requests.get(f"{BASE_URL}/api/results/figures", timeout=5)
        assert r_fig.status_code == 200, r_fig.text
        figs = r_fig.json()
        assert figs["count"] in (10, 12), f"Expected 10 or 12 figures, got {figs['count']}"

        # Test document/slide upload, listing, direct static serving, and path traversal guard
        r_up = requests.post(
            f"{BASE_URL}/api/files/upload",
            files={"file": ("sample_slides.pptx", b"PK\x03\x04dummy-pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation")},
            timeout=5,
        )
        assert r_up.status_code == 200, r_up.text
        up_data = r_up.json()
        assert up_data["file_type"] == "slide", up_data
        assert up_data["url"].startswith("/uploads/"), up_data

        r_list = requests.get(f"{BASE_URL}/api/files", timeout=5)
        assert r_list.status_code == 200, r_list.text
        assert any(f["saved_as"] == up_data["saved_as"] for f in r_list.json()["files"])

        r_direct = requests.get(f"{BASE_URL}{up_data['url']}", timeout=5)
        assert r_direct.status_code == 200 and r_direct.content.startswith(b"PK\x03\x04")

        r_trav = requests.post(f"{BASE_URL}/api/files/open-local/..%5Cmain.py", timeout=5)
        assert r_trav.status_code in (400, 404), r_trav.text

        # Clean up test artifact from uploads/
        uploaded_path = REPO_ROOT / "backend" / "uploads" / up_data["saved_as"]
        if uploaded_path.exists():
            uploaded_path.unlink()

        print("All live FastAPI backend endpoint tests passed!")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    main()
