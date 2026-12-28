"""Color real de cada cubierta a partir de la ortofoto PNOA (raw/orto-*.jpg). A la web solo va un color por volumen."""
import numpy as np
import rasterio
from rasterio import features
from rasterio.transform import from_origin

import config as c

N = c.ORTHO_SIDE * c.ORTHO_PX  # píxeles de lado del mosaico
RES = 2 * c.ORTHO_HALF / N


def files():
    fs = [c.RAW / f"orto-{j}{i}.jpg" for j in range(c.ORTHO_SIDE) for i in range(c.ORTHO_SIDE)]
    return fs if all(f.exists() for f in fs) else []


def mosaic():
    out = np.zeros((N, N, 3), "u1")  # filas de norte a sur
    for k, f in enumerate(files()):
        j, i = divmod(k, c.ORTHO_SIDE)
        with rasterio.open(f) as ds:
            out[j * c.ORTHO_PX:(j + 1) * c.ORTHO_PX, i * c.ORTHO_PX:(i + 1) * c.ORTHO_PX] = np.moveaxis(ds.read(), 0, 2)
    return out


def offset(img, labels, reach=12, step=2):
    """Desfase (filas, columnas) entre foto y Catastro: el que deja los tejados más uniformes por dentro."""
    m = N // 2
    w = slice(m - 1400, m + 1400, 2)
    lab = labels[w, w].ravel()
    ok = lab > 0
    lab = lab[ok]
    cnt = np.maximum(np.bincount(lab), 1)
    best = (np.inf, 0, 0)
    for dr in range(-reach, reach + 1, step):
        for dc in range(-reach, reach + 1, step):
            v = img[m - 1400 + dr:m + 1400 + dr:2, m - 1400 + dc:m + 1400 + dc:2].mean(2).ravel()[ok]
            s, s2 = np.bincount(lab, v), np.bincount(lab, v * v)
            best = min(best, ((s2 - s * s / cnt).sum(), dr, dc))
    return best[1:]


def dominant(px):
    """Media del grupo de color más numeroso: descarta sombras, placas solares y chimeneas."""
    px = px.astype(float)
    lum = px.mean(1)
    centre = np.array([px[np.argsort(lum)[int(q * (len(px) - 1))]] for q in (0.15, 0.5, 0.85)])
    for _ in range(8):
        near = ((px[:, None] - centre) ** 2).sum(2).argmin(1)
        centre = np.array([px[near == k].mean(0) if (near == k).any() else centre[k] for k in range(3)])
    size = np.bincount(near, minlength=3)
    size = np.where(centre.mean(1) < 70, size * 0.4, size)  # lo muy oscuro suele ser sombra
    return centre[size.argmax()]


def colours(parts, o):
    """(n, 3) sRGB de 0 a 255, corregido de la neblina de la foto; -1 donde no hay bastantes píxeles."""
    img = mosaic()
    west, north = c.SEED[0] - c.ORTHO_HALF - o[0], c.SEED[1] + c.ORTHO_HALF - o[1]
    tr = from_origin(west, north, RES, RES)
    whole = features.rasterize(((p, i + 1) for i, (p, _) in enumerate(parts)), (N, N), transform=tr, dtype="int32")
    dr, dc = offset(img, whole)
    print(f"Ortofoto: desfase con el Catastro {dc * RES:+.2f} m este, {-dr * RES:+.2f} m norte")
    # Los bordes mezclan alero, calle y casa vecina: se mira solo el interior.
    inner = [(q, i + 1) for i, (p, _) in enumerate(parts)
             if not (q := p.buffer(-0.7) if p.buffer(-0.7).area > 3 else p.buffer(-0.3)).is_empty]
    lab = features.rasterize(inner, (N, N), transform=tr, dtype="int32")
    r, k = np.nonzero(lab)
    ids = lab[r, k]
    px = img[np.clip(r + dr, 0, N - 1), np.clip(k + dc, 0, N - 1)]
    order = np.argsort(ids, kind="stable")
    ids, px = ids[order], px[order]
    out = np.full((len(parts), 3), -1.0)
    starts = np.searchsorted(ids, np.arange(1, len(parts) + 2))
    for i in range(len(parts)):
        a, b = starts[i], starts[i + 1]
        if b - a >= 24:
            out[i] = dominant(px[a:b])
    ok = out[:, 0] >= 0
    v = np.clip((out[ok] - 18) / 225, 0, 1) * [1.025, 1, 0.955]  # la neblina azulea la foto
    grey = v.mean(1, keepdims=True)
    out[ok] = np.clip(grey * 0.88 + (v - grey) * 1.6, 0, 1) * 255
    out[(out[:, 0] >= 0) & (out.max(1) < 80)] = -1  # casi negro: sombra o placas solares
    return out


def palette(rgb, n=48):
    """Reduce a `n` colores: (paleta, índice por volumen; 255 = sin dato)."""
    ok = rgb[:, 0] >= 0
    v = rgb[ok]
    pal = v[np.argsort(v @ [0.5, 0.3, -0.4])][np.linspace(0, len(v) - 1, n).astype(int)].copy()
    for _ in range(25):
        near = ((v[:, None] - pal) ** 2).sum(2).argmin(1)
        pal = np.array([v[near == k].mean(0) if (near == k).any() else pal[k] for k in range(n)])
    index = np.full(len(rgb), 255, "u1")
    index[ok] = ((v[:, None] - pal) ** 2).sum(2).argmin(1)
    return ["#%02x%02x%02x" % tuple(int(round(x)) for x in p) for p in pal], index
