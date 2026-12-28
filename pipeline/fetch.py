"""Descarga los datos abiertos a pipeline/raw. Cada fuente se omite si ya existe."""
import io
import json
import re
import sys
import zipfile

import requests
from lxml import etree
from pyproj import Transformer

import config as c

S = requests.Session()
S.headers["User-Agent"] = "lahiguera-3d/0.1 (proyecto personal)"
ATOM = {"a": "http://www.w3.org/2005/Atom"}


def catastro(feed, suffix, dst):
    """Del feed ATOM provincial, el fichero `suffix` del ZIP del municipio."""
    dst = c.RAW / dst
    if dst.exists():
        return
    r = S.get(feed, timeout=90)
    r.raise_for_status()
    root = etree.fromstring(r.content)
    pat = re.compile(r"^\s*\d{5}-\s*" + c.MUNICIPIO, re.I)
    urls = []
    for e in root.iterfind("a:entry", ATOM):
        if pat.search(e.findtext("a:title", "", ATOM)):
            # La URL puede venir en <link href> o en <id>, y lleva espacios sin codificar.
            cand = [l.get("href") or "" for l in e.iterfind("a:link", ATOM)]
            cand.append(e.findtext("a:id", "", ATOM))
            urls += [u.strip().replace("http://", "https://") for u in cand
                     if u.strip().lower().endswith(".zip")]
    if len(set(urls)) != 1:
        sys.exit(f"Catastro: esperaba 1 ZIP y encontré {urls}. Revisa MUNICIPIO en config.py")
    r = S.get(urls[0], timeout=300)
    r.raise_for_status()
    with zipfile.ZipFile(io.BytesIO(r.content)) as z:
        name = next(n for n in z.namelist() if n.lower().endswith(suffix))
        dst.write_bytes(z.read(name))
    print("Catastro OK:", name)


def mdt():
    dst = c.RAW / "mdt05.tif"
    if dst.exists():
        return
    (x, y), h = c.SEED, c.FETCH_HALF
    r = S.get(c.WCS, timeout=180, params=[
        ("service", "WCS"), ("version", "2.0.1"), ("request", "GetCoverage"),
        ("coverageId", c.WCS_COVERAGE), ("format", "image/tiff"),
        ("subset", f"x({x - h:.0f},{x + h:.0f})"), ("subset", f"y({y - h:.0f},{y + h:.0f})"),
    ])
    r.raise_for_status()
    # Un error OGC llega como XML con HTTP 200: se valida la firma TIFF.
    if r.content[:2] not in (b"II", b"MM"):
        sys.exit("IGN: la respuesta no es un TIFF:\n" + r.text[:600])
    dst.write_bytes(r.content)
    print("MDT05 OK")


def ortho():
    """Ortofoto del casco, para el color de los tejados."""
    side = 2 * c.ORTHO_HALF / c.ORTHO_SIDE
    for j in range(c.ORTHO_SIDE):  # de norte a sur
        for i in range(c.ORTHO_SIDE):
            dst = c.RAW / f"orto-{j}{i}.jpg"
            if dst.exists():
                continue
            x, y = c.SEED[0] - c.ORTHO_HALF + i * side, c.SEED[1] + c.ORTHO_HALF - (j + 1) * side
            r = S.get(c.ORTHO_WMS, timeout=120, params={
                "SERVICE": "WMS", "VERSION": "1.3.0", "REQUEST": "GetMap", "LAYERS": c.ORTHO_LAYER, "STYLES": "",
                "CRS": "EPSG:25830", "BBOX": f"{x},{y},{x + side},{y + side}",
                "WIDTH": c.ORTHO_PX, "HEIGHT": c.ORTHO_PX, "FORMAT": "image/jpeg"})
            r.raise_for_status()
            if r.content[:2] != b"\xff\xd8":
                sys.exit("IGN: la ortofoto no es un JPEG:\n" + r.text[:600])
            dst.write_bytes(r.content)
            print("Ortofoto OK:", dst.name)


def osm():
    dst = c.RAW / "osm.json"
    if dst.exists():
        return
    (x, y), h = c.SEED, c.FETCH_HALF
    w, s, e, n = Transformer.from_crs(25830, 4326, always_xy=True).transform_bounds(
        x - h, y - h, x + h, y + h)
    bb = f"{s},{w},{n},{e}"
    q = f'[out:json][timeout:60];(way["highway"]({bb});node["natural"="tree"]({bb}););out geom;'
    for url in c.OVERPASS:
        try:
            r = S.post(url, data={"data": q}, timeout=90)
            r.raise_for_status()
            data = r.json()
            # Un fallo de Overpass puede llegar con HTTP 200, "remark" y datos a medias.
            if data.get("remark") or not data.get("elements"):
                raise ValueError(data.get("remark") or "respuesta vacía")
        except (requests.RequestException, ValueError) as err:
            print(f"Overpass no disponible ({url}): {err}")
            continue
        dst.write_text(json.dumps(data), encoding="utf-8")
        print("OSM OK:", url, data.get("osm3s", {}).get("timestamp_osm_base"))
        return
    data = osm_api(f"{w},{s},{e},{n}")
    dst.write_text(json.dumps(data), encoding="utf-8")
    print("OSM OK: API de OpenStreetMap")


POI = ("amenity", "leisure", "tourism", "shop")


def poi():
    """Parques, pistas, mobiliario y sitios con nombre de OSM."""
    dst = c.RAW / "poi.json"
    if dst.exists():
        return
    (x, y), h = c.SEED, c.FETCH_HALF
    w, s, e, n = Transformer.from_crs(25830, 4326, always_xy=True).transform_bounds(
        x - h, y - h, x + h, y + h)
    q = "".join(f'nwr["{k}"]({s},{w},{n},{e});' for k in POI)
    q = f"[out:json][timeout:60];({q});out geom;"
    for url in c.OVERPASS:
        try:
            r = S.post(url, data={"data": q}, timeout=90)
            r.raise_for_status()
            data = r.json()
            if data.get("remark") or not data.get("elements"):
                raise ValueError(data.get("remark") or "respuesta vacía")
        except (requests.RequestException, ValueError) as err:
            print(f"Overpass no disponible ({url}): {err}")
            continue
        break
    else:
        data = poi_api(f"{w},{s},{e},{n}")
    dst.write_text(json.dumps(data), encoding="utf-8")
    print("OSM sitios OK:", len(data["elements"]))


def poi_api(bbox):
    """Lo mismo desde la API de OSM (solo puntos y vías; las relaciones se pierden)."""
    r = S.get(c.OSM_API, params={"bbox": bbox}, timeout=120)
    r.raise_for_status()
    els = r.json()["elements"]
    nodes = {el["id"]: el for el in els if el["type"] == "node"}
    out = []
    for el in els:
        if not any(k in el.get("tags", {}) for k in POI):
            continue
        if el["type"] == "node":
            out.append(el)
        elif el["type"] == "way":
            geom = [{"lat": nodes[i]["lat"], "lon": nodes[i]["lon"]} for i in el["nodes"] if i in nodes]
            out.append({"type": "way", "id": el["id"], "tags": el["tags"], "geometry": geom})
    return {"elements": out}


def osm_api(bbox):
    """Misma zona desde la API de OSM, con la forma que da Overpass con "out geom"."""
    r = S.get(c.OSM_API, params={"bbox": bbox}, timeout=120)
    r.raise_for_status()
    els = r.json()["elements"]
    nodes = {el["id"]: el for el in els if el["type"] == "node"}
    out = [el for el in nodes.values() if el.get("tags", {}).get("natural") == "tree"]
    for el in els:
        if el["type"] == "way" and "highway" in el.get("tags", {}):
            geom = [{"lat": nodes[i]["lat"], "lon": nodes[i]["lon"]} for i in el["nodes"] if i in nodes]
            out.append({"type": "way", "id": el["id"], "tags": el["tags"], "geometry": geom})
    if not out:
        sys.exit("OSM: la API no devolvió calles en la zona")
    return {"elements": out}


if __name__ == "__main__":
    c.RAW.mkdir(exist_ok=True)
    catastro(c.CATASTRO_FEED, "buildingpart.gml", "buildingpart.gml")
    catastro(c.CATASTRO_FEED, "building.gml", "building.gml")  # año y uso
    catastro(c.ADDRESS_FEED, ".gml", "address.gml")
    mdt()
    ortho()
    osm()
    poi()
