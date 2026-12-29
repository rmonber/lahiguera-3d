"""raw/* -> web/public/data/town.bin (binario compacto en coordenadas locales).

Formato: 'LHG1' | uint32 longitud JSON | JSON (relleno a 4 bytes) | secciones.
Coordenadas y alturas: int16 * SCALE metros. x = este, y = norte.
"""
import argparse
import json
import re
import struct
import unicodedata

import numpy as np
import rasterio
from lxml import etree
from pyproj import Transformer
from shapely import STRtree, make_valid
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

import config as c
import lidar
import ortho
import streets

SCALE = 0.05
WIDTHS = {"primary": 8, "secondary": 7.5, "tertiary": 7, "residential": 5.5, "living_street": 5,
          "unclassified": 5, "service": 3.5, "pedestrian": 5, "track": 3, "footway": 2,
          "path": 1.5, "steps": 2}


def local(el):
    return etree.QName(el).localname if isinstance(el.tag, str) else ""


def ring(el):
    for d in el.iter():
        if local(d) == "posList":
            a = np.array(d.text.split(), float).reshape(-1, 2)
            return a[:, ::-1] if a[0, 0] > 1e6 else a  # por si viniera norte,este
    return None


USES = {"1_residential": 1, "3_industrial": 2, "2_agriculture": 3, "4_3_publicServices": 4, "4_2_retail": 5}


def read_buildings():
    """Año de construcción y uso de cada edificio del Catastro: {referencia: (año, uso)}. 0 = sin dato."""
    path, out = c.RAW / "building.gml", {}
    if not path.exists():
        return out
    for _, el in etree.iterparse(str(path), events=("end",)):
        if local(el) != "Building":
            continue
        ref = next((v for k, v in el.attrib.items() if k.endswith("}id")), "")
        year = use = 0
        for d in el.iter():
            n, text = local(d), (d.text or "").strip()
            if n == "beginning" and text[:4].isdigit():
                year = int(text[:4])
            elif n == "currentUse":
                use = USES.get(text, 0)
        out[ref] = (year, use)
        el.clear()
    return out


def read_parts():
    """Volúmenes [(polígono, plantas)] y, en paralelo, la referencia de su edificio."""
    parts, refs = [], []
    for _, el in etree.iterparse(str(c.RAW / "buildingpart.gml"), events=("end",)):
        if local(el) != "BuildingPart":
            continue
        floors, polys = 0, []
        ref = next((v for k, v in el.attrib.items() if k.endswith("}id")), "").rsplit("_part", 1)[0]
        for d in el.iter():
            n = local(d)
            if n == "numberOfFloorsAboveGround" and (d.text or "").strip():
                floors = int(float(d.text))
            elif n in ("PolygonPatch", "Polygon"):
                ext, holes = None, []
                for r in d:
                    if local(r) == "exterior":
                        ext = ring(r)
                    elif local(r) == "interior":
                        holes.append(ring(r))
                if ext is not None and len(ext) >= 4:
                    polys.append(Polygon(ext, [h for h in holes if h is not None and len(h) >= 4]))
        el.clear()
        if floors < 1:  # patios y sótanos
            continue
        for p in polys:
            p = make_valid(p).simplify(0.2)
            for g in getattr(p, "geoms", [p]):
                if g.geom_type == "Polygon" and g.area > 4:
                    parts.append((orient(g), min(floors, 20)))
                    refs.append(ref)
    if not parts:
        raise SystemExit("No hay BuildingPart con plantas sobre rasante")
    return parts, refs


def recenter(parts):
    """Mean-shift: sube hasta la zona más densa y evita los cortijos dispersos."""
    pts = np.array([p.centroid.coords[0] for p, _ in parts])
    o = np.array(c.SEED)
    for _ in range(40):
        near = pts[np.hypot(*(pts - o).T) < c.RADIUS]
        if not len(near):
            raise SystemExit("No hay edificios cerca de SEED; corrígelo en config.py")
        new = near.mean(0)
        if np.hypot(*(new - o)) < 0.5:
            break
        o = new
    return np.round(o)


def terrain(o):
    n = int(2 * c.HALF / c.STEP) + 1
    e = o[0] - c.HALF + np.arange(n) * c.STEP
    m = o[1] - c.HALF + np.arange(n) * c.STEP
    with rasterio.open(c.RAW / "mdt05.tif") as ds:
        z = ds.read(1).astype(float)
        if ds.nodata is not None:
            z[z == ds.nodata] = np.nan
        z[(z < -50) | (z > 4000)] = np.nan
        inv = ~ds.transform
        col = inv.a * e + inv.c - 0.5
        row = inv.e * m + inv.f - 0.5
    if col.min() < 0 or row.min() < 0 or col.max() > z.shape[1] - 1 or row.max() > z.shape[0] - 1:
        raise SystemExit("El MDT no cubre el área: ajusta SEED, borra raw/mdt05.tif y repite fetch.py")
    c0 = np.minimum(col.astype(int), z.shape[1] - 2)
    r0 = np.minimum(row.astype(int), z.shape[0] - 2)
    fc, fr = (col - c0)[None, :], (row - r0)[:, None]
    g = lambda dr, dc: z[np.ix_(r0 + dr, c0 + dc)]
    h = (g(0, 0) * (1 - fr) + g(1, 0) * fr) * (1 - fc) + (g(0, 1) * (1 - fr) + g(1, 1) * fr) * fc
    if np.isnan(h).any():
        h = np.where(np.isnan(h), np.nanmedian(h), h)
    alt = float(h[n // 2, n // 2])
    return h - alt, alt, n  # filas de sur a norte


def read_osm(o):
    data = json.loads((c.RAW / "osm.json").read_text(encoding="utf-8"))
    tr = Transformer.from_crs(4326, 25830, always_xy=True)
    area = box(-c.HALF, -c.HALF, c.HALF, c.HALF)
    roads, trees, squares, buried = [], [], [], set()
    for el in data["elements"]:
        tags = el.get("tags", {})
        if el["type"] == "way" and tags.get("highway") in WIDTHS and len(el.get("geometry", [])) > 1:
            x, y = tr.transform([p["lon"] for p in el["geometry"]], [p["lat"] for p in el["geometry"]])
            xy, width = np.c_[x, y] - o, WIDTHS[tags["highway"]]
            if tags.get("area") == "yes" and len(xy) > 3 and np.allclose(xy[0], xy[-1]):
                # Plaza: el recinto es la superficie; su contorno se queda (ancho 0) para nombres y fachadas.
                squares.append({"k": "square", "n": tags.get("name", ""), "xy": np.round(xy[:-1], 1).reshape(-1).tolist()})
                width = 0
            g = LineString(xy).intersection(area)
            for l in getattr(g, "geoms", [g]):
                if l.geom_type == "LineString" and l.length > 1:
                    if tags.get("tunnel", "no") != "no":
                        buried.add(len(roads))  # pasa por debajo: no asienta el terreno
                    roads.append((l, width, tags.get("name", "")))
        elif el["type"] == "node" and tags.get("natural") == "tree":
            x, y = tr.transform(el["lon"], el["lat"])
            if area.contains(Point(x - o[0], y - o[1])):
                trees.append((x - o[0], y - o[1]))
    return roads, trees, squares, buried


# Lo que se lleva a la web de OSM, y lo que se dibuja como superficie.
PLACES = {"park", "pitch", "playground", "swimming_pool", "sports_centre", "bench", "drinking_water",
          "viewpoint", "townhall", "place_of_worship", "school", "library", "marketplace", "pharmacy",
          "bank", "community_centre", "social_facility", "doctors", "fuel"}
GREEN = {"park", "pitch", "playground", "swimming_pool"}


def read_places(o):
    """Sitios de OSM en coordenadas locales: [{k, n, s, b, xy}]. xy: un punto o un anillo sin cerrar."""
    path = c.RAW / "poi.json"
    if not path.exists():
        return []
    tr = Transformer.from_crs(4326, 25830, always_xy=True)
    out = []
    for el in json.loads(path.read_text(encoding="utf-8"))["elements"]:
        tags = el.get("tags", {})
        kind = next((tags[k] for k in ("leisure", "amenity", "tourism", "shop")
                     if tags.get(k) in PLACES), None)
        geom = [el] if el["type"] == "node" else el.get("geometry", [])
        if not kind or not geom:
            continue
        x, y = tr.transform([p["lon"] for p in geom], [p["lat"] for p in geom])
        xy = np.c_[x, y] - o
        if len(xy) > 3 and np.allclose(xy[0], xy[-1]):
            xy = xy[:-1]
        elif len(xy) > 1:  # línea abierta: no es un recinto
            continue
        if np.abs(xy).max() >= c.HALF - 20:
            continue
        item = {"k": kind, "xy": np.round(xy, 1).reshape(-1).tolist()}
        # Errata habitual en OSM: un punto pegado entre dos palabras.
        name = re.sub(r"(?<=[a-zñáéíóú]{3})\.(?=[a-zñáéíóú])", " ", tags.get("name", "")).strip()
        if name:
            item["n"] = name
        if tags.get("sport"):
            item["s"] = tags["sport"]
        if tags.get("building"):
            item["b"] = 1
        out.append(item)
    return out


def area(place):
    xy = np.array(place["xy"]).reshape(-1, 2)
    return make_valid(Polygon(xy)) if len(xy) > 2 else None


VIAS = {"CL": "Calle", "AV": "Avenida", "PZ": "Plaza", "TR": "Travesía", "CR": "Carretera",
        "CM": "Camino", "CT": "Cuesta"}


def cadastre_name(text):
    """"CR ARJONA DE" -> "Carretera de Arjona"."""
    for short, full in (("NTRA ", "NUESTRA "), (" SRA ", " SEÑORA "), ("CONSOLACIO", "CONSOLACIÓN"), ("VALLES", "VALLÉS")):
        text = re.sub(short + (r"\b" if short[-1] != " " else ""), full, text)
    kind, _, rest = text.partition(" ")
    words = rest.lower().split()
    tail = []
    while words and words[-1] in ("de", "del", "la", "las", "los"):
        tail.insert(0, words.pop())
    name = " ".join(w if w in ("de", "del", "la", "las", "los", "y") else w.capitalize() for w in words)
    return " ".join([VIAS.get(kind, kind.capitalize()), *tail, name])


def read_portals(o, roads):
    """Portales del Catastro: {streets: [nombre], list: [[calle, número, e, n]]}."""
    path = c.RAW / "address.gml"
    if not path.exists():
        return {"streets": [], "list": []}
    streets, found = {}, []
    for _, el in etree.iterparse(str(path), events=("end",)):
        kind = local(el)
        if kind == "ThoroughfareName":
            key = next(v for k, v in el.attrib.items() if k.endswith("}id"))
            streets[key] = next((d.text.strip() for d in el.iter() if local(d) == "text" and d.text), "")
            el.clear()
        elif kind == "Address":
            pos = number = street = None
            for d in el.iter():
                n = local(d)
                if n == "pos":
                    pos = np.array(d.text.split()[:2], float) - o
                elif n == "designator" and not len(d):
                    number = (d.text or "").strip()
                elif n == "component":
                    ref = next((v for k, v in d.attrib.items() if k.endswith("}href")), "")
                    if ".TN." in ref:
                        street = ref.lstrip("#")
            # Sin número ("S-N") o en diseminado no hay portal que buscar.
            if pos is not None and street and number and number[0] in "123456789" and np.abs(pos).max() < c.HALF - 20:
                found.append((street, number, pos))
            el.clear()
    named = [r for r in roads if r[2]]
    tree = STRtree([r[0] for r in named]) if named else None
    names = {}
    for key in {s for s, _, _ in found}:
        raw = streets.get(key, "")
        if not raw or raw.startswith("DS "):
            continue
        # Se usa el nombre de OSM (el del visor) si la mayoría de sus portales dan a una misma calle.
        near = [named[tree.nearest(Point(p))][2] for s, _, p in found if s == key] if tree else []
        best = max(set(near), key=near.count) if near else ""
        plain = lambda s: unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()
        same = best and set(plain(cadastre_name(raw)).split()[1:]) & set(plain(best).split()[1:]) - {"de", "del", "la"}
        names[key] = best if same and near.count(best) > len(near) / 2 else cadastre_name(raw)
    order = sorted(set(names.values()))
    out, seen = [], set()
    for street, number, p in found:
        if street not in names or (names[street], number) in seen:
            continue
        seen.add((names[street], number))
        out.append([order.index(names[street]), number, round(float(p[0]), 1), round(float(p[1]), 1)])
    return {"streets": order, "list": out}


def edges(poly):
    for r in (poly.exterior, *poly.interiors):
        a = np.array(r.coords)
        yield from zip(a[:-1], a[1:])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--demo", action="store_true", help="marca los datos como sintéticos")
    args = ap.parse_args()

    raw, refs = read_parts()
    o = recenter(raw)
    from shapely.affinity import translate
    parts = [(translate(p, -o[0], -o[1]), f) for p, f in raw]
    keep = [i for i, (p, _) in enumerate(parts) if p.centroid.distance(Point(0, 0)) < c.RADIUS]
    parts = [parts[i] for i in keep]
    known = read_buildings()
    facts = [known.get(refs[i], (0, 0)) for i in keep]
    print(f"Catastro: {sum(y > 0 for y, _ in facts)}/{len(parts)} volúmenes con año y {sum(u > 0 for _, u in facts)} con uso")
    h, alt, n = terrain(o)
    roads, trees, squares, buried = read_osm(o)
    grades = streets.profiles(roads, o, h, alt, buried)
    modelled = unary_union([area(s) for s in squares if s["n"] in c.MODELLED])
    places = [p for p in read_places(o) if not (p["k"] == "bench" and modelled.contains(Point(p["xy"][:2])))] + squares
    portals = read_portals(o, roads)
    parks = [g for p in places if p["k"] == "park" and (g := area(p))]
    open_air = [g for p in places if p["k"] in GREEN and (g := area(p))]

    eave = rise = np.zeros(len(parts))
    tree_h = []
    olives = []
    if lidar.files():
        pts = lidar.load(o)
        ground = lidar.Ground(h, alt)
        eave, rise = lidar.roofs(parts, pts[lidar.BUILDING], ground)
        found = lidar.trees(parts, roads, pts[lidar.VEGETATION], ground, parks)
        found = [t for t in found if not modelled.buffer(1).contains(Point(t[:2]))]
        veg = np.concatenate([pts[lidar.MEDIUM], pts[lidar.VEGETATION]])
        olives = [t for t in lidar.olives(parts, roads, veg, ground, open_air) if not modelled.contains(Point(t[:2]))]
        ok = eave > 0
        floors_h = np.array([f for _, f in parts])
        for f in (1, 2, 3):
            m = ok & (floors_h == f)
            if m.any():
                print(f"LiDAR {f} planta(s): alero mediano {np.median(eave[m]):.1f} m ({m.sum()} volúmenes)")
        print(f"LiDAR: {ok.sum()}/{len(parts)} con altura, {(rise > 0).sum()} inclinados, {len(found)} árboles")
        if found:  # sustituyen a los de OSM, que son muy pocos
            trees = [(x, y) for x, y, _ in found]
            tree_h = [z for _, _, z in found]

    roof_pal, roof_idx = [], np.full(len(parts), 255, "u1")
    if ortho.files():
        roof_pal, roof_idx = ortho.palette(ortho.colours(parts, o))
        print(f"Ortofoto: {(roof_idx < 255).sum()}/{len(parts)} cubiertas con color")

    tree = STRtree([p for p, _ in parts])
    rtree = STRtree([r[0] for r in roads]) if roads else None
    rings_per, ring_len, floors, doors, xy, neigh = [], [], [], [], [], []
    for i, (p, f) in enumerate(parts):
        rs = [np.array(r.coords)[:-1] for r in (p.exterior, *p.interiors)]
        rings_per.append(len(rs))
        floors.append(f)
        for r in rs:
            ring_len.append(len(r))
            xy.extend(r)
        best, door = 12.0, -1  # puerta: arista libre más próxima a una calle
        for k, (a, b) in enumerate(edges(p)):
            d = b - a
            L = float(np.hypot(*d))
            mid = (a + b) / 2
            q = Point(mid + np.array([d[1], -d[0]]) / max(L, 1e-6) * 0.5)  # hacia fuera
            nb = max((parts[j][1] for j in tree.query(q, "within") if j != i), default=0)
            neigh.append(min(nb, 255))
            if nb == 0 and L > 2 and rtree is not None:
                dist = roads[rtree.nearest(Point(mid))][0].distance(Point(mid))
                if dist < best:
                    best, door = dist, k
        doors.append(door)

    names = sorted({r[2] for r in roads if r[2]})
    q16 = lambda a: np.round(np.asarray(a, float).reshape(-1) / SCALE).astype("<i2")
    sections = {
        "terrain": q16(h),
        "bRings": np.array(rings_per, "u1"), "ringLen": np.array(ring_len, "<u2"),
        "bFloors": np.array(floors, "u1"), "bDoor": np.array(doors, "<i2"),
        "bXY": q16(xy), "edgeN": np.array(neigh, "u1"),
        "roadLen": np.array([len(r[0].coords) for r in roads], "<u2"),
        "roadW": np.array([round(r[1] * 10) for r in roads], "u1"),
        "roadName": np.array([names.index(r[2]) if r[2] else -1 for r in roads], "<i2"),
        "roadXY": q16([pt[:2] for r in roads for pt in r[0].coords]),
        "roadZn": np.array([len(z) for z in grades], "<u2"),  # cotas por vial, a distancias iguales
        "roadZ": np.round(np.concatenate(grades) * 100).astype("<i2"),  # cm
        "trees": q16(trees),
        "treeH": np.array([min(round(z * 10), 255) for z in tree_h], "u1"),
        "olives": q16([(x, y) for x, y, _ in olives]),
        "oliveH": np.array([min(round(z * 10), 255) for _, _, z in olives], "u1"),
        "bEave": np.array([min(round(z * 10), 255) for z in eave], "u1"),  # decímetros; 0 = sin dato
        "bRise": np.array([round(z * 10) for z in rise], "u1"),
        "bYear": np.array([min(max(y - 1850, 1), 255) if y else 0 for y, _ in facts], "u1"),  # 1850 + n; 0 = sin dato
        "bUse": np.array([u for _, u in facts], "u1"),  # índice de USES; 0 = sin dato
        "bRoof": roof_idx,  # índice de roofs; 255 = sin dato
    }
    index, blob = {}, b""
    for k, a in sections.items():
        index[k] = [len(blob), int(a.size), a.dtype.str.lstrip("<|")]
        blob += a.tobytes()
        blob += b"\0" * (-len(blob) % 4)
    meta = json.dumps({"origin": o.tolist(), "alt": alt, "n": n, "step": c.STEP, "scale": SCALE,
                       "demo": args.demo, "names": names, "roofs": roof_pal, "places": places, "portals": portals, "sections": index},
                      ensure_ascii=False, separators=(",", ":")).encode()
    meta += b" " * (-len(meta) % 4)
    c.OUT.parent.mkdir(parents=True, exist_ok=True)
    c.OUT.write_bytes(b"LHG1" + struct.pack("<I", len(meta)) + meta + blob)
    print(f"{len(parts)} volúmenes, {len(roads)} viales, {len(trees)} árboles, {len(olives)} olivos, "
          f"{len(places)} sitios, {len(portals['list'])} portales en {len(portals['streets'])} calles, centro {o}, cota {alt:.0f} m -> {c.OUT.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
