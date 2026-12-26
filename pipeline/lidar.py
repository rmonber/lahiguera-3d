"""Alturas, tejados y árboles a partir de PNOA-LiDAR (raw/lidar/*.laz, EPSG:25830).

Catastro sigue mandando en plantas y número de volúmenes: aquí solo se miden
alturas sobre el terreno que dibuja la web. Sin datos suficientes se devuelve 0
y el visor usa plantas x 3 m.
"""
import laspy
import numpy as np
import shapely
from shapely import STRtree

import config as c

MEDIUM, VEGETATION, BUILDING = 4, 5, 6  # clases ASPRS: vegetación media, alta y edificio
MIN_PTS = 8
FLAT = 0.7        # m: con menos desnivel, el tejado se considera plano
MAX_RISE = 3.0
TREE_MIN = 2.5    # m sobre el suelo
TREE_NEAR = 10.0  # m a una calle con nombre: deja fuera los olivares de alrededor


def files():
    return sorted((c.RAW / "lidar").glob("*.la[sz]"))


def load(o):
    """Puntos de vegetación alta y edificio dentro del área, en coordenadas locales."""
    out = {MEDIUM: [], VEGETATION: [], BUILDING: []}
    for f in files():
        with laspy.open(f) as r:
            for chunk in r.chunk_iterator(2_000_000):
                x, y = np.asarray(chunk.x) - o[0], np.asarray(chunk.y) - o[1]
                z, k = np.asarray(chunk.z), np.asarray(chunk.classification)
                area = (np.abs(x) < c.HALF) & (np.abs(y) < c.HALF)
                for cls, acc in out.items():
                    m = area & (k == cls)
                    acc.append(np.c_[x[m], y[m], z[m]])
    return {k: np.concatenate(v) for k, v in out.items()}


class Ground:
    """Cota absoluta del terreno exportado (la misma malla que usa el visor)."""

    def __init__(self, h, alt):
        self.z, self.n = h + alt, h.shape[0]

    def __call__(self, x, y):
        col = np.clip((x + c.HALF) / c.STEP, 0, self.n - 1.001)
        row = np.clip((y + c.HALF) / c.STEP, 0, self.n - 1.001)
        i, j = col.astype(int), row.astype(int)
        u, v = col - i, row - j
        z = self.z
        return ((z[j, i] * (1 - u) + z[j, i + 1] * u) * (1 - v)
                + (z[j + 1, i] * (1 - u) + z[j + 1, i + 1] * u) * v)


def roofs(parts, pts, ground):
    """(alero, desnivel) en metros por volumen. alero = 0 significa sin datos."""
    tree = STRtree(shapely.points(pts[:, :2]))
    eave, rise = np.zeros(len(parts)), np.zeros(len(parts))
    for i, (p, _) in enumerate(parts):
        inner = p.buffer(-0.4)  # el borde mezcla medianeras y patios
        idx = tree.query(inner, "contains") if inner.area > 4 else []
        if len(idx) < MIN_PTS:
            idx = tree.query(p, "contains")
        if len(idx) < MIN_PTS:
            continue
        v = np.concatenate([np.array(r.coords)[:-1] for r in (p.exterior, *p.interiors)])
        g = ground(v[:, 0], v[:, 1]).mean()
        lo, mid, hi = np.percentile(pts[idx, 2], [15, 50, 90]) - g
        if mid < 2.0:
            continue
        if hi - lo < FLAT:
            eave[i] = mid
        else:
            eave[i] = max(lo, 2.2)
            rise[i] = min(max(hi - eave[i], 0), MAX_RISE)
    return eave, rise


def trees(parts, roads, pts, ground, parks=()):
    """(x, y, altura) de las copas junto a calles con nombre o en parques: máximos locales en rejilla de 1 m."""
    named = [r[0] for r in roads if r[2]]
    if not named or not len(pts):
        return []
    height = pts[:, 2] - ground(pts[:, 0], pts[:, 1])
    pts, height = pts[height > TREE_MIN], height[height > TREE_MIN]
    size = int(2 * c.HALF)
    col, row = (pts[:, 0] + c.HALF).astype(int), (pts[:, 1] + c.HALF).astype(int)
    top, count = np.zeros((size, size)), np.zeros((size, size))
    np.maximum.at(top, (row, col), height)
    np.add.at(count, (row, col), 1)
    found = []
    for j, i in zip(*np.nonzero(top)):
        win = (slice(max(j - 2, 0), j + 3), slice(max(i - 2, 0), i + 3))
        if top[j, i] >= top[win].max() and count[win].sum() >= 6:
            found.append((i - c.HALF + 0.5, j - c.HALF + 0.5, min(top[j, i], 20)))
    if not found:
        return []
    f = np.array(found)
    p = shapely.points(f[:, :2])
    near = np.zeros(len(f), bool)
    near[STRtree(named).query(p, "dwithin", TREE_NEAR)[0]] = True
    if parks:
        near[STRtree(list(parks)).query(p, "intersects")[0]] = True
    inside = STRtree([g.buffer(0.8) for g, _ in parts]).query(p, "within")[0]
    near[inside] = False
    keep = []
    for t in sorted(f[near].tolist(), key=lambda t: -t[2]):  # sin copas encimadas
        if all((t[0] - k[0]) ** 2 + (t[1] - k[1]) ** 2 > 9 for k in keep):
            keep.append(t)
    return keep


def olives(parts, roads, pts, ground, open_air=()):
    """(x, y, altura) de los árboles del campo (casi todos olivos): los que trees() deja fuera."""
    if not len(pts):
        return []
    height = pts[:, 2] - ground(pts[:, 0], pts[:, 1])
    sel = (height > 1.2) & (height < 9)
    pts, height = pts[sel], height[sel]
    size = int(2 * c.HALF)
    col, row = (pts[:, 0] + c.HALF).astype(int), (pts[:, 1] + c.HALF).astype(int)
    top, count = np.zeros((size, size)), np.zeros((size, size))
    np.maximum.at(top, (row, col), height)
    np.add.at(count, (row, col), 1)
    found = []
    for j, i in zip(*np.nonzero(top)):
        win = (slice(max(j - 3, 0), j + 4), slice(max(i - 3, 0), i + 4))
        if top[j, i] >= top[win].max() and count[win].sum() >= 10:
            found.append((i - c.HALF + 0.5, j - c.HALF + 0.5, top[j, i]))
    if not found:
        return []
    f = np.array(found)
    p = shapely.points(f[:, :2])
    out = np.ones(len(f), bool)
    out[STRtree([g for g, _ in parts]).query(p, "dwithin", 3.0)[0]] = False
    if open_air:  # parques, pistas y piscinas no son olivar
        out[STRtree(list(open_air)).query(p, "intersects")[0]] = False
    if roads:
        lines = [r[0] for r in roads]
        out[STRtree(lines).query(p, "dwithin", 5.0)[0]] = False
        named = [r[0] for r in roads if r[2]]
        if named:  # estos ya salen como árboles de calle
            out[STRtree(named).query(p, "dwithin", TREE_NEAR)[0]] = False
    keep, cells = [], {}
    for x, y, z in sorted(f[out].tolist(), key=lambda t: -t[2]):  # una copa cada 5 m como mucho
        i, j = int(x // 5), int(y // 5)
        if any((x - a) ** 2 + (y - b) ** 2 < 25
               for di in (-1, 0, 1) for dj in (-1, 0, 1) for a, b in cells.get((i + di, j + dj), ())):
            continue
        cells.setdefault((i, j), []).append((x, y))
        keep.append((x, y, z))
    return keep
