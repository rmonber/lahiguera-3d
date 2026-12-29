"""Rasante de cada vial: cota del eje, continua en los cruces y sin baches.

La malla de 5 m del MDT mezcla la calle con los solares de al lado y saca rampas y
baches que no existen. Aquí se mide el suelo sobre la propia calzada con los puntos
LiDAR de clase 2 (o con el MDT si no hay LiDAR) y se ajusta un perfil suave.
"""
import laspy
import numpy as np
import shapely
from shapely import STRtree

import config as c
import lidar

GAP = 3.0      # m entre puntos del perfil
SMOOTH = 10.0  # peso de no cambiar de pendiente: alisa ondas de menos de unos 30 m
STRAIGHT = 0.77  # coseno: dos tramos que se siguen casi rectos son la misma calle
MIN_PTS = 5


def ground_points(o, roads):
    """Puntos de suelo (clase 2) sobre las calzadas, en coordenadas locales."""
    size = int(2 * c.HALF)
    near = np.zeros((size, size), bool)
    for line, width, _ in roads:
        for s in np.arange(0, line.length + 1, 1.0):
            p, r = line.interpolate(s), int(np.ceil(max(width / 2, 1.5)))
            i, j = int(p.x + c.HALF), int(p.y + c.HALF)
            near[max(j - r, 0):j + r + 1, max(i - r, 0):i + r + 1] = True
    out = []
    for f in lidar.files():
        with laspy.open(f) as r:
            for chunk in r.chunk_iterator(2_000_000):
                k = np.asarray(chunk.classification) == 2
                x, y = np.asarray(chunk.x)[k] - o[0], np.asarray(chunk.y)[k] - o[1]
                z = np.asarray(chunk.z)[k]
                m = (np.abs(x) < c.HALF - 1) & (np.abs(y) < c.HALF - 1)
                x, y, z = x[m], y[m], z[m]
                m = near[(y + c.HALF).astype(int), (x + c.HALF).astype(int)]
                out.append(np.c_[x[m], y[m], z[m]])
    return np.concatenate(out) if out else np.empty((0, 3))


def solve(rows, target, x):
    """Mínimos cuadrados dispersos por gradiente conjugado. rows: (fila, columna, valor)."""
    r, k, v = rows
    A = lambda q: np.bincount(r, v * q[k], len(target))
    T = lambda q: np.bincount(k, v * q[r], len(x))
    x = x.copy()
    res = T(target - A(x))
    p, rr = res.copy(), res @ res
    for _ in range(4000):
        if rr < 1e-8:
            break
        q = T(A(p))
        a = rr / (p @ q)
        x += a * p
        res -= a * q
        rr, old = res @ res, rr
        p = res + rr / old * p
    return x


def profiles(roads, o, h, alt, buried=()):
    """Por vial, cotas (m sobre `alt`) repartidas por igual a lo largo de su longitud (ninguna en los túneles)."""
    dem = lidar.Ground(h, 0)
    pts = ground_points(o, roads) if lidar.files() else np.empty((0, 3))
    tree = STRtree(shapely.points(pts[:, :2])) if len(pts) else None
    ids, xy, chains, radius = {}, [], [], []
    for line, width, _ in roads:  # los vértices de OSM se comparten en los cruces
        V, chain, at = np.array(line.coords)[:, :2], [], []
        s = 0.0
        for i, p in enumerate(V):
            if i:
                L = float(np.hypot(*(p - V[i - 1])))
                m = max(int(np.ceil(L / GAP)), 1)
                for q in range(1, m):
                    chain.append(len(xy)); at.append(s + L * q / m)
                    xy.append(V[i - 1] + (p - V[i - 1]) * q / m); radius.append(width / 2)
                s += L
            key = (round(p[0], 2), round(p[1], 2))
            if key not in ids:
                ids[key] = len(xy); xy.append(p); radius.append(width / 2)
            if not chain or chain[-1] != ids[key]:
                chain.append(ids[key]); at.append(s)
        chains.append((chain, at))
    xy = np.array(xy)
    seen, weight = dem(xy[:, 0], xy[:, 1]), np.full(len(xy), 0.2)
    measured = 0
    for i, p in enumerate(xy):
        if tree is None:
            break
        near = tree.query(shapely.Point(p), "dwithin", distance=min(max(radius[i], 1.5), 3.0))
        if len(near) >= MIN_PTS:
            seen[i], weight[i] = np.median(pts[near, 2]) - alt, 1.0
            measured += 1

    triples = [(a, b, d) for ch, _ in chains for a, b, d in zip(ch, ch[1:], ch[2:])]
    ends = {}
    for ch, _ in chains:
        if len(ch) > 1:
            ends.setdefault(ch[0], []).append(ch[1])
            ends.setdefault(ch[-1], []).append(ch[-2])
    unit = lambda a, b: (xy[b] - xy[a]) / max(np.hypot(*(xy[b] - xy[a])), 1e-6)
    for b, out in ends.items():  # la calle sigue en el tramo más recto
        pairs = [(-(unit(b, a) @ unit(b, d)), a, d) for i, a in enumerate(out) for d in out[i + 1:]]
        if pairs and max(pairs)[0] > STRAIGHT:
            triples.append((max(pairs)[1], b, max(pairs)[2]))
    n, z = len(xy), seen.copy()
    a, b, d = np.array(triples).T
    l1, l2 = np.maximum(np.hypot(*(xy[b] - xy[a]).T), 0.3), np.maximum(np.hypot(*(xy[d] - xy[b]).T), 0.3)
    row = n + np.arange(len(triples))
    for _ in range(4):  # descuenta los puntos que se salen (coches, bordillos, muros)
        w = weight / np.sqrt(1 + ((z - seen) / 0.15) ** 2)
        rows = (np.concatenate([np.arange(n), row, row, row]), np.concatenate([np.arange(n), a, b, d]),
                np.concatenate([w, SMOOTH / l1, -SMOOTH * (1 / l1 + 1 / l2), SMOOTH / l2]))
        z = solve(rows, np.concatenate([w * seen, np.zeros(len(triples))]), z)
    print(f"Rasantes: {measured}/{n} puntos medidos con LiDAR; diferencia mediana con el MDT "
          f"{np.median(np.abs(z - dem(xy[:, 0], xy[:, 1]))):.2f} m")
    out = []
    for i, (ch, at) in enumerate(chains):
        if i in buried:
            out.append(np.empty(0))
            continue
        count = max(int(np.ceil(at[-1] / GAP)) + 1, 2)
        out.append(np.interp(np.linspace(0, at[-1], count), at, z[ch]))
    return out
