"""Recreate the two fixed crops from public, offset-corrected COGs."""

from pathlib import Path
from contextlib import ExitStack
import rasterio as rio
from rasterio.windows import Window
from rasterio.enums import Resampling
import numpy as np


def crop(date, dest):
    scene = "S2B_44PLA_" + date + "_0_L2A"
    base = f"https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/44/P/LA/2025/{int(date[4:6])}/{scene}/"
    win = Window(3328, 9024, 768, 640)
    bands = ["B02", "B03", "B04", "B08", "SCL"]
    arrays = []
    with ExitStack() as stack:
        for band in bands:
            ds = stack.enter_context(rio.open(base + band + ".tif"))
            factor = 2 if band == "SCL" else 1
            window = Window(*(x / factor for x in win.flatten()))
            if ds.crs.to_epsg() != 32644 or ds.res != (10 * factor, 10 * factor):
                raise ValueError("Unexpected grid")
            tr = ds.window_transform(window)
            if (tr.c, tr.f) != (333280, 1509780):
                raise ValueError("Unexpected crop")
            if factor == 1:
                affine = tr
            arrays.append(
                ds.read(
                    1,
                    window=window,
                    out_shape=(640, 768),
                    resampling=Resampling.nearest,
                )
            )
    with rio.open(
        dest,
        "w",
        driver="GTiff",
        width=768,
        height=640,
        count=5,
        dtype="uint16",
        crs="EPSG:32644",
        transform=affine,
        compress="deflate",
    ) as f:
        f.write(np.stack(arrays).astype("uint16"))
        f.descriptions = tuple(bands)
        f.update_tags(
            date="2025-" + date[4:6] + "-" + date[6:],
            scene=scene,
            source=base + "B03.tif",
        )


if __name__ == "__main__":
    dest = Path("regenerated")
    dest.mkdir(exist_ok=True)
    with rio.Env(
        GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
        CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif",
    ):
        crop("20250203", dest / "feb.tif")
        crop("20250325", dest / "mar.tif")
