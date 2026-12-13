from pathlib import Path
import zipfile

root = Path(__file__).resolve().parent
html = (root / "static/index.html").read_text(encoding="utf-8-sig")
for js in ["data", "sites", "catalog", "explore", "ui"]:
    html = html.replace(
        f'<script src="static/{js}.js"></script>',
        "<script>"
        + (root / f"static/{js}.js").read_text(encoding="utf-8-sig")
        + "</script>",
    )
(root.parent / "2P-Submission.html").write_text(html, encoding="utf-8")
with zipfile.ZipFile(
    root.parent / "2P-Submission.zip", "w", zipfile.ZIP_DEFLATED
) as z:
    z.write(root.parent/"2P-Submission.html","2P/2P-Submission.html")
    for pattern in [
        "*.py",
        "*.md","*.pdf","report.html",
        "*.txt",
        "*.bat",
        "static/*",
        "data/*.tif",
        "data/*.jpg",
        "screens/*.jpg",
        ".gitignore",
    ]:
        for p in root.glob(pattern):
            z.write(p, "2P/" + p.relative_to(root).as_posix())
