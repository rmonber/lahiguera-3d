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

## Fase 2 (LiDAR) — hecha, pendiente del visto bueno
- PNOA-LiDAR 3ª cobertura (2024), 4 ficheros en `pipeline/raw/lidar/` (descarga manual).
- 2.288 de 2.499 volúmenes con altura medida; alero mediano 3,5 / 5,9 / 8,0 m en 1 / 2 / 3 plantas.
- Azoteas planas y tejados inclinados según el desnivel medido (cumbrera: la del lado largo).
- 641 árboles (vegetación alta a menos de 10 m de una calle con nombre). `town.bin` 269 KB (119 KB con gzip).

## Siguiente: Fase 3 (rendimiento)
- Medido (build de producción, 22-12): descarga total 257 KB (objetivo < 2 MB); 8 llamadas y 344 mil triángulos en móvil, 11 y 455 mil en escritorio.
- Contador opcional con `?fps`; medición con `tools/medir.mjs`. Contenedor de pruebas `lahiguera-3d-prueba` en :8131 (solo LAN).
- Pixel 9a (22-12, probado por el mantenedor): 60-105 fps a pie, 91 en vista aérea, peor fotograma 25 ms. No hace falta optimizar. Escritorio sin medir.
