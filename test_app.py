import unittest
import tempfile
from pathlib import Path
from fastapi import UploadFile, HTTPException
from app import data, scene, layer, MemoryFile, inspect, cv2, np


class TestAtlas(unittest.TestCase):
    def test_common_area(self):
        a, b = [scene(name)[1] for name in ("feb", "mar")]
        common = np.isfinite(a + b)
        self.assertEqual(common.sum(), 491364)
        self.assertEqual(
            [int(((x > 0) & common).sum()) for x in (a, b)], [24694, 21517]
        )

    def test_products(self):
        for name in ("feb", "mar"):
            _, w, v, profile, _ = scene(name)
            for kind in ("rgb", "mask", "ndwi", "ndvi"):
                with MemoryFile(layer(name, kind, 0.17).body) as mem, mem.open() as ds:
                    self.assertEqual(ds.transform, profile["transform"])
                    self.assertEqual(ds.crs.to_epsg(), 32644)
                    if kind == "rgb":
                        self.assertEqual(ds.count, 3)
                    else:
                        expected = {"mask": w > 0.17, "ndwi": w, "ndvi": v}[kind]
                        np.testing.assert_array_equal(
                            ds.read(1), np.where(np.isfinite(w), expected, -9999)
                        )

    def run_file(self, path):
        with path.open("rb") as f:
            return inspect(UploadFile(f, filename=path.name, size=path.stat().st_size))

    def test_reject(self):
        with self.assertRaises(HTTPException):
            self.run_file(data / "feb.tif")

    def test_camera(self):
        sample = data / "sample5.jpg"
        self.assertEqual(sum(b[-1] > 0.5 for b in self.run_file(sample)[0]["boxes"]), 3)
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "sample.avi"
            im = cv2.imread(str(sample))
            out = cv2.VideoWriter(
                str(p), cv2.VideoWriter_fourcc(*"MJPG"), 5, im.shape[1::-1]
            )
            for _ in range(15):
                out.write(im)
            out.release()
            self.assertEqual([f["time"] for f in self.run_file(p)], [0, 1, 2])


if __name__ == "__main__":
    unittest.main()
