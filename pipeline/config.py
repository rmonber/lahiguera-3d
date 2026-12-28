"""Parámetros compartidos del pipeline. Todo en EPSG:25830 (metros)."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "raw"
OUT = ROOT.parent / "web" / "public" / "data" / "town.bin"

# Punto de partida aproximado; bake.py lo recentra solo sobre el casco urbano.
SEED = (412_900.0, 4_203_050.0)
RADIUS = 650.0        # m de casco urbano que se conservan
HALF = 750.0          # semilado del terreno exportado
STEP = 5.0            # malla del MDT05
FETCH_HALF = 1_400.0  # semilado descargado (margen para recentrar)

# Catastro puede conservar la denominación antigua del municipio.
MUNICIPIO = r"(LA\s?HIGUERA|HIGUERA DE ARJONA)\b"
CATASTRO_FEED = "https://www.catastro.hacienda.gob.es/INSPIRE/buildings/23/ES.SDGC.bu.atom_23.xml"
ADDRESS_FEED = "https://www.catastro.hacienda.gob.es/INSPIRE/Addresses/23/ES.SDGC.ad.atom_23.xml"
WCS = "https://servicios.idee.es/wcs-inspire/mdt"
WCS_COVERAGE = "Elevacion25830_5"
# Plazas modeladas a mano en la web (web/src/lib/plaza.ts): sus árboles y bancos no salen de aquí.
MODELLED = {"Plaza del 1 de Mayo"}
# Ortofoto PNOA (IGN, CC BY 4.0 scne.es): mosaico de ORTHO_SIDE x ORTHO_SIDE imágenes a 25 cm/píxel.
ORTHO_WMS = "https://www.ign.es/wms-inspire/pnoa-ma"
ORTHO_LAYER = "OI.OrthoimageCoverage"
ORTHO_HALF = 800.0
ORTHO_SIDE = 2
ORTHO_PX = 3200  # el servicio admite 4096 como máximo
# Se prueban en orden: el principal a veces devuelve 502 o no responde.
OVERPASS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
]
# Último recurso: API principal de OSM (pensada para editar; solo para esta zona pequeña).
OSM_API = "https://api.openstreetmap.org/api/0.6/map.json"
