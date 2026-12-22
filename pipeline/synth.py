"""Genera en raw/ un pueblo FICTICIO con los mismos formatos que las fuentes reales.
Sirve para probar bake.py y el visor sin conexión. No representa Lahiguera."""
import json

import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.transform import from_origin

import config as c

rng = np.random.default_rng(7)
X, Y = c.SEED
c.RAW.mkdir(exist_ok=True)
if any((c.RAW / f).exists() for f in ("buildingpart.gml", "mdt05.tif", "osm.json")):
    raise SystemExit("raw/ ya contiene datos: no los sobrescribo. Vacíala antes de generar la demo.")

# --- MDT
h, s = c.FETCH_HALF, c.STEP
n = int(2 * h / s)
g = (np.arange(n) + 0.5) * s - h
e, m = np.meshgrid(g, g[::-1])
z = 370 + 22 * np.exp(-(e**2 + m**2) / 330**2) + 9 * np.sin(e / 210) * np.cos(m / 260)
with rasterio.open(c.RAW / "mdt05.tif", "w", driver="GTiff", width=n, height=n, count=1,
                   dtype="float32", crs="EPSG:25830", transform=from_origin(X - h, Y + h, s, s)) as d:
    d.write(z.astype("float32"), 1)

# --- Manzanas y viario
ang = np.radians(17)
R = np.array([[np.cos(ang), -np.sin(ang)], [np.sin(ang), np.cos(ang)]])
W = lambda p: R @ np.array(p, float) + (X, Y)
parts = []
bw, bh, st = 62, 30, 7
for i in range(-5, 6):
    for j in range(-8, 9):
        ox, oy = i * (bw + st), j * (bh + st)
        if np.hypot(ox, oy) > 330 or (i, j) == (0, 0):  # la plaza queda libre
            continue
        for side in (0, 1):
            x = 0.0
            while x < bw - 4:
                w = min(rng.uniform(6, 11), bw - x)
                if bw - x - w < 4:
                    w = bw - x
                dep = rng.uniform(9, 13)
                y0, y1 = (0, dep) if side == 0 else (bh - dep, bh)
                q = [(ox + a - bw / 2, oy + b - bh / 2) for a, b in
                     ((x, y0), (x + w, y0), (x + w, y1), (x, y1))]
                parts.append((q, int(rng.choice([1, 2, 2, 2, 3]))))
                x += w
gml = ['<gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:bu="urn:bu">']
for q, f in parts:
    pos = " ".join(f"{v:.2f}" for p in q + q[:1] for v in W(p))
    gml.append(
        "<gml:featureMember><bu:BuildingPart><bu:geometry><gml:Surface><gml:patches><gml:PolygonPatch>"
        f"<gml:exterior><gml:LinearRing><gml:posList>{pos}</gml:posList></gml:LinearRing></gml:exterior>"
        "</gml:PolygonPatch></gml:patches></gml:Surface></bu:geometry>"
        f"<bu:numberOfFloorsAboveGround>{f}</bu:numberOfFloorsAboveGround></bu:BuildingPart></gml:featureMember>")
gml.append("</gml:FeatureCollection>")
(c.RAW / "buildingpart.gml").write_text("\n".join(gml), encoding="utf-8")

tr = Transformer.from_crs(25830, 4326, always_xy=True)
geo = lambda p: dict(zip(("lon", "lat"), tr.transform(*W(p))))
els = []
for i in range(-5, 7):
    x = i * (bw + st) - (bw + st) / 2
    els.append({"type": "way", "tags": {"highway": "residential", "name": f"Calle de prueba {i + 6}"},
                "geometry": [geo((x, -330)), geo((x, 330))]})
for j in range(-8, 10):
    y = j * (bh + st) - (bh + st) / 2
    els.append({"type": "way", "tags": {"highway": "residential", "name": f"Travesía de prueba {j + 9}"},
                "geometry": [geo((-380, y)), geo((380, y))]})
els += [{"type": "node", "tags": {"natural": "tree"}, **geo((a, b))} for a in (-22, -11, 11, 22) for b in (-9, 9)]
(c.RAW / "osm.json").write_text(json.dumps({"elements": els}), encoding="utf-8")
print(len(parts), "edificios ficticios")
