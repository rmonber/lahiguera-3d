# Lahiguera 3D

Paseo web en primera persona por el casco urbano, generado con datos abiertos.

## Arranque

```bash
# Visor (incluye un pueblo ficticio de prueba)
cd web && npm install && npm run dev

# Datos reales de Lahiguera
cd pipeline
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python fetch.py   # Catastro + MDT05 + OSM -> raw/
python bake.py    # raw/ -> web/public/data/town.bin

# Datos reales en contenedor (sin instalar nada)
docker build -t lahiguera-pipeline pipeline
docker run --rm -v "$PWD":/p -w /p/pipeline lahiguera-pipeline sh -c "python fetch.py && python bake.py"

# Producción
cd web && docker build -t lahiguera-3d . && docker run -p 8080:80 lahiguera-3d
```

`town.bin` se copia dentro de la imagen: ejecuta `bake.py` antes de `docker build`.

## Estructura

| Archivo | Qué hace |
|---|---|
| `pipeline/config.py` | Centro, radio y URLs |
| `pipeline/fetch.py` | Descarga; omite lo que ya esté en `raw/` |
| `pipeline/bake.py` | Recentra, limpia, detecta medianeras y puertas, y exporta el binario |
| `pipeline/lidar.py` | Alturas, tejados y árboles desde PNOA-LiDAR (opcional) |
| `pipeline/synth.py` | Datos ficticios para pruebas (exige `raw/` vacía; luego `bake.py --demo`) |
| `web/src/lib/town.ts` | Decodifica; altura, colisiones y nombre de calle |
| `web/src/lib/build.ts` | Geometría: muros, tejados, ventanas, suelo y árboles |
| `web/src/lib/controls.ts` | Teclado, ratón y táctil |

## Qué es dato y qué es invención

- **Dato:** planta de los edificios, número de plantas, relieve, calles y sus nombres.
- **Aproximación:** 3 m por planta, tejados, colores, puertas y ventanas.
- **Árboles:** solo los que estén cartografiados en OSM.

## Siguientes pasos

1. LiDAR PNOA (3ª cobertura): alturas reales, tejados y árboles.
2. Iglesia, ayuntamiento y plaza modelados a mano.
3. Notas de corrección desde dentro del paseo.

## LiDAR (opcional)
La descarga es manual: en el [Centro de Descargas del CNIG](https://centrodedescargas.cnig.es/CentroDescargas/lidar-tercera-cobertura)
baja `PNOA-2024-AND-{412,413}-{4203,4204}-H30-NPC01.laz` (~232 MB) a `pipeline/raw/lidar/` y ejecuta `bake.py`.
Sin esos ficheros se usan las plantas del Catastro x 3 m y los árboles de OpenStreetMap.

## Atribución (no la quites del pie)

Dirección General del Catastro · MDT05 y PNOA-LiDAR CC BY 4.0 scne.es · colaboradores de OpenStreetMap (ODbL)

## Licencia

Código y modelos propios: [PolyForm Noncommercial 1.0.0](LICENSE.md). Puedes usarlo, probarlo, modificarlo y compartirlo **sin fines comerciales**, conservando la licencia y el aviso de autoría. Para un uso comercial hace falta permiso del autor.

La licencia no cubre los datos ni las bibliotecas de terceros, que mantienen sus propias condiciones: Catastro, MDT05 y PNOA-LiDAR del IGN (CC BY 4.0) y OpenStreetMap (ODbL, que sí permite uso comercial de sus datos).
