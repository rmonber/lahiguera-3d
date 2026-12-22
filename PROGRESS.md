# Estado

## Fase 0 (entorno) — hecha
- Visor en Docker (`compose.yaml`, puerto 8130) con los datos ficticios.
- `npm run check` y `npm run build` sin errores; capturas en escritorio y móvil con la consola limpia (`tools/screenshot.mjs`).
- Capturas sin GPU: no miden fps.

## Repositorio público
- Guía de contribución y comprobación automática de los pull requests: hechas.
- Licencia: PolyForm Noncommercial 1.0.0 (`LICENSE.md`).

## Fase 1 (datos reales) — hecha
- Catastro (23040-LAHIGUERA), MDT05 y OSM descargados; `pipeline/raw/` fuera de git.
- ~1.060 edificios (2.499 volúmenes), 135 viales (84 con nombre), 24 árboles; `town.bin` 261 KB (110 KB con gzip).
- Calles que atraviesan edificios: 0,5 % de la longitud. Centro: 412981, 4203038.
- Overpass caído el 22-12: la descarga usó la API de OSM como último recurso.
- `web/public/data/town.bin` es ya el pueblo real.

## Siguiente: Fase 2 (LiDAR)
- 3ª cobertura publicada (vuelo 2024, NPC01, 5 ptos/m²). Descarga manual (reCAPTCHA) en el CNIG, serie `LIDA3`, ~232 MB:
  `PNOA-2024-AND-{412,413}-{4203,4204}-H30-NPC01.laz` -> `pipeline/raw/lidar/`
- Pendiente: recibir los ficheros; alturas por edificio, tejados, árboles; añadir atribución PNOA-LiDAR en el pie.
