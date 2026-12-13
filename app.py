import os

os.environ["OPENCV_IO_MAX_IMAGE_PIXELS"] = "20000000"
from pathlib import Path
import base64, tempfile, hashlib, urllib.request, threading
import cv2, numpy as np, rasterio as rio
from rasterio.warp import transform
from rasterio.io import MemoryFile
from fastapi import FastAPI, HTTPException, UploadFile, File, Query
from fastapi.responses import HTMLResponse, Response
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from functools import lru_cache
from typing import Literal

root = Path(__file__).resolve().parent
data = root / "data"
app = FastAPI(title="2P Aquatic Monitoring")
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
lock = threading.Lock()
model = data / "detector.onnx"
sha = "afadfaaf185894b4ca53a59c6ab36215f60d7bb66cd029bc6456e205be14a7e1"
url = "https://huggingface.co/akridge/yolo11-fish-detector-grayscale/resolve/ee89537a26ba73122c1ca99c58ff23a91b361fda/train/weights/yolo11n-fish-detector-grayscale.onnx"


@lru_cache
def engine():
    import onnxruntime as ort

    if not model.exists():
        with urllib.request.urlopen(url, timeout=60) as f:
            raw = f.read(12000000)
        if hashlib.sha256(raw).hexdigest() != sha:
            raise ValueError("Invalid model")
        model.write_bytes(raw)
    if hashlib.sha256(model.read_bytes()).hexdigest() != sha:
        raise ValueError("Check model digest")
    return ort.InferenceSession(str(model), providers=["CPUExecutionProvider"])


def encoded(im, ext=".jpg"):
    return base64.b64encode(cv2.imencode(ext, im)[1]).decode()


def detect(im, sec=0):
    h, w = im.shape[:2]
    k = 640 / max(w, h)
    W, H = max(1, round(w * k)), max(1, round(h * k))
    x, y = (640 - W) // 2, (640 - H) // 2
    frame = np.full((640, 640), 114, np.uint8)
    frame[y : y + H, x : x + W] = cv2.resize(
        cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (W, H)
    )
    s = engine()
    p = s.run(
        None, {s.get_inputs()[0].name: np.tile(frame, (1, 3, 1, 1)).astype("f") / 255}
    )[0][0].T
    p = p[p[:, 4] >= 0.1].copy()
    p[:, :2] -= p[:, 2:4] / 2
    boxes = []
    for i in np.asarray(
        cv2.dnn.NMSBoxes(p[:, :4].tolist(), p[:, 4].tolist(), 0.099, 0.45)
    ).flatten():
        l, t, a, b, c = map(float, p[i])
        l, r = np.clip([(l - x) / W, (l + a - x) / W], 0, 1)
        t, d = np.clip([(t - y) / H, (t + b - y) / H], 0, 1)
        if r > l and d > t:
            boxes.append([l, t, r - l, d - t, c])
    return dict(
        image=encoded(
            cv2.resize(im, (960, max(1, round(h * 960 / w)))) if w > 960 else im
        ),
        boxes=boxes,
        time=sec,
    )


@app.post("/inspect")
def inspect(file: UploadFile = File(...)):
    if not file.size or file.size > 60000000:
        raise HTTPException(413, "Choose a file under 60 MB.")
    ext = Path(file.filename or "").suffix.lower()
    if ext not in [".jpg", ".jpeg", ".png", ".mp4", ".avi", ".mov"]:
        raise HTTPException(415, "Use JPG, PNG, MP4, MOV or AVI.")
    with lock:
        try:
            if ext in [".jpg", ".jpeg", ".png"]:
                im = cv2.imdecode(np.frombuffer(file.file.read(), np.uint8), 1)
                if im is None:
                    raise ValueError()
                return [detect(im)]
            with tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / ("clip" + ext)
                path.write_bytes(file.file.read())
                v = cv2.VideoCapture(str(path), cv2.CAP_FFMPEG)
                try:
                    fps = v.get(cv2.CAP_PROP_FPS)
                    if not 0 < fps <= 240:
                        raise ValueError()
                    frames = []
                    for i in range(min(3600, int(np.ceil(30 * fps)))):
                        if not v.grab():
                            break
                        if i >= round(len(frames) * max(1, fps)):
                            ok, im = v.retrieve()
                            if not ok:
                                break
                            frames.append(detect(im, i / fps))
                    if not frames:
                        raise ValueError()
                    return frames
                finally:
                    v.release()
        except (ValueError, cv2.error):
            raise HTTPException(
                422, "Cannot read media. Check codec, resolution and model."
            )
        except OSError:
            raise HTTPException(503, "Check connection for first model download.")


@lru_cache
def scene(name):
    with rio.open(data / (name + ".tif")) as f:
        b, g, r, n, s = f.read().astype("f")
        good = np.isin(s, [4, 5, 6, 7]) & ((g + n) > 0) & ((n + r) > 0)

        def index(a, b):
            return np.divide(a - b, a + b, out=np.full_like(a, np.nan), where=good)

        rgb = (255 * np.clip(np.stack([b, g, r], 2) / 2800, 0, 1) ** 0.74).astype(
            "uint8"
        )
        return rgb, index(g, n), index(n, r), f.profile, f.tags()


@app.get("/layer/{name}/{kind}")
def layer(
    name: Literal["feb", "mar"],
    kind: Literal["mask", "ndwi", "ndvi", "rgb"],
    cut: float = Query(0, ge=-1, le=1),
):
    rgb, w, v, profile, tags = scene(name)
    mask = np.where(np.isfinite(w), w > np.float32(cut), -9999)
    a = {"mask": mask, "ndwi": w, "ndvi": v, "rgb": rgb.transpose(2, 0, 1)}[kind]
    if kind == "rgb":
        profile.update(count=3, dtype="uint8", nodata=None, photometric="RGB")
    else:
        profile.update(count=1, dtype="float32", nodata=-9999)
        a = np.nan_to_num(a, nan=-9999).astype("f")[None]
    with MemoryFile() as mem:
        with mem.open(**profile) as f:
            f.write(a)
            f.update_tags(
                scene=tags["scene"],
                product=kind,
                threshold=str(cut) if kind == "mask" else "",
            )
        return Response(
            mem.read(),
            media_type="image/tiff",
            headers={
                "Content-Disposition": f'attachment; filename="2P-{name}-{kind}.tif"'
            },
        )


@app.get("/")
def home():
    return HTMLResponse((root / "static/index.html").read_text(encoding="utf-8-sig"))


from fastapi.staticfiles import StaticFiles

app.mount("/static", StaticFiles(directory=root / "static"))
if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8765)
