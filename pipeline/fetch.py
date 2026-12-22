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


def catastro():
    dst = c.RAW / "buildingpart.gml"
    if dst.exists():
        return
    r = S.get(c.CATASTRO_FEED, timeout=90)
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
        name = next(n for n in z.namelist() if n.lower().endswith("buildingpart.gml"))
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


def osm():
    dst = c.RAW / "osm.json"
    if dst.exists():
        return
    (x, y), h = c.SEED, c.FETCH_HALF
    w, s, e, n = Transformer.from_crs(25830, 4326, always_xy=True).transform_bounds(
        x - h, y - h, x + h, y + h)
    bb = f"{s},{w},{n},{e}"
    q = f'[out:json][timeout:60];(way["highway"]({bb});node["natural"="tree"]({bb}););out geom;'
    r = S.post(c.OVERPASS, data={"data": q}, timeout=120)
    r.raise_for_status()
    dst.write_text(json.dumps(r.json()), encoding="utf-8")
    print("OSM OK")


if __name__ == "__main__":
    c.RAW.mkdir(exist_ok=True)
    catastro()
    mdt()
    osm()
