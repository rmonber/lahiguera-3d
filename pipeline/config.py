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
WCS = "https://servicios.idee.es/wcs-inspire/mdt"
WCS_COVERAGE = "Elevacion25830_5"
OVERPASS = "https://overpass-api.de/api/interpreter"
