from app import scene, cv2, np, transform
import json

a, b = [scene(t)[1] for t in ["feb", "mar"]]
_, labels, stats, _ = cv2.connectedComponentsWithStats((b > 0).astype("uint8"), 8)
sites = []
for i in np.argsort(-stats[:, 4])[1:]:
    x, y, w, h, n = map(int, stats[i])
    if n < 300:
        break
    mask = (labels == i).astype("uint8")
    _, _, _, (u, v) = cv2.minMaxLoc(cv2.distanceTransform(mask, cv2.DIST_L2, 5))
    lon, lat = transform(
        "EPSG:32644", "EPSG:4326", [333285 + 10 * u], [1509775 - 10 * v]
    )
    contours = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]
    path = "".join(
        "M"
        + " ".join(
            "%d,%d" % tuple(p) for p in cv2.approxPolyDP(c, 1, True).reshape(-1, 2)
        )
        + "Z"
        for c in contours
    )
    sites.append(
        dict(
            x=u,
            y=v,
            lon=lon[0],
            lat=lat[0],
            ha=n / 100,
            overlap=int(((a > 0) & (mask > 0)).sum()) / 100,
            path=path,
            edge=x * y == 0 or x + w == 768 or y + h == 640,
        )
    )
    print(len(sites), u, v, n)
open("static/sites.js", "w").write("const pools=" + json.dumps(sites) + ";")
