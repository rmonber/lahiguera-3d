"""Estrellas visibles a simple vista -> web/public/data/stars.bin (ascensión recta, declinación y magnitud en int16).
Fuente: d3-celestial de Olaf Frohn (BSD-3), https://github.com/ofrohn/d3-celestial. Solo usa la biblioteca estándar."""
import json
import struct
import urllib.request
from pathlib import Path

BASE = "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/"
OUT = Path(__file__).resolve().parent.parent / "web/public/data"

stars = json.load(urllib.request.urlopen(BASE + "data/stars.6.json"))["features"]
data = bytearray()
for s in stars:
    mag = s["properties"]["mag"]
    if mag > 5:
        continue
    ra, dec = s["geometry"]["coordinates"]  # grados; ra entre -180 y 180
    data += struct.pack("<3h", round(ra / 180 * 32767), round(dec / 90 * 32767), round(mag * 100))
(OUT / "stars.bin").write_bytes(data)
(OUT / "stars-LICENSE.txt").write_bytes(urllib.request.urlopen(BASE + "LICENSE").read())
print(f"{len(data) // 6} estrellas, {len(data)} bytes")
