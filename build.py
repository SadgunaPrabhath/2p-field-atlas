from app import scene, encoded, transform, root, detect, cv2, data, base64, np
import json


def package(name):
    rgb, w, v, p, t = scene(name)
    corners = [p["transform"] * (x, y) for y in (0, 640) for x in (0, 768)]
    coords = transform(p["crs"], "EPSG:4326", *zip(*corners))

    def pack(a):
        return base64.b64encode(a.astype("<f4").tobytes()).decode()

    print(name, np.sum(w > 0) / 100)
    return dict(
        image=encoded(rgb), water=pack(w), veg=pack(v), corners=coords, date=t["date"]
    )


if __name__ == "__main__":
    result = dict(
        scenes=list(map(package, ["feb", "mar"])),
        fish=detect(cv2.imread(str(data / "sample5.jpg"))),
    )
    (root / "static/data.js").write_text(
        "const DATA=" + json.dumps(result, allow_nan=False), encoding="utf8"
    )
