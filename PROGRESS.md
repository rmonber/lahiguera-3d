# Estado

## Fase 0 (entorno) — hecha
- Visor en Docker (`compose.yaml`, puerto 8130) con los datos ficticios.
- `npm run check` y `npm run build` sin errores; capturas en escritorio y móvil con la consola limpia (`tools/screenshot.mjs`).
- Capturas sin GPU: no miden fps.

## Repositorio público
- Guía de contribución y comprobación automática de los pull requests: hechas.
- Licencia: PolyForm Noncommercial 1.0.0 (`LICENSE.md`).

## Fase 1 (datos reales) — hecha, pendiente del visto bueno
- Catastro (23040-LAHIGUERA), MDT05 y OSM descargados; `pipeline/raw/` fuera de git.
- ~1.060 edificios (2.499 volúmenes), 135 viales (84 con nombre), 24 árboles; `town.bin` 261 KB (110 KB con gzip).
- Calles que atraviesan edificios: 0,5 % de la longitud. Centro: 412981, 4203038.
- Overpass caído el 22-12: la descarga usó la API de OSM como último recurso.
- `web/public/data/town.bin` real sin commit hasta el visto bueno.

## Siguiente: Fase 2 (LiDAR)
