# Lahiguera 3D

Paseo web en primera persona por el casco urbano de Lahiguera (Jaén) con datos abiertos. Web estática, fluida en móvil (Pixel 9a) y escritorio. Sin login ni backend, solo casco urbano, sin misiones ni multijugador. Idioma: español.

## Reglas
- Lee README.md y el código antes de cambiar nada. No reescribas lo que funciona.
- No inventes endpoints, capas ni campos: compruébalos con una petición real o di que no lo sabes.
- Trabajar siempre en contenedores; no instalar paquetes en la máquina anfitriona.
- No desplegar ni cambiar infraestructura sin permiso del mantenedor.
- No publicar nada en Internet sin permiso.
- Commits pequeños y estado en PROGRESS.md.
- Cada cambio actualiza en el mismo commit los `.md` afectados (README, PROGRESS, CLAUDE, CONTRIBUTING) y se sube a GitHub.
- `pipeline/raw/`, `.venv` y `node_modules` fuera de git.
- Conservar en el pie la atribución a Catastro, IGN y OpenStreetMap.
- No usar `npm audit fix --force` (bajaría Astro a la 5).

## Datos ya verificados (por el mantenedor)
- Catastro: feed ATOM de `pipeline/config.py`. Sin descargas masivas por WFS (ovc.catastro.meh.es cortó conexiones).
- El municipio puede figurar como LAHIGUERA o HIGUERA DE ARJONA. No confundir con Higuera de Calatrava.
- IGN: WCS 2.0.1, cobertura `Elevacion25830_5`, ejes `x` e `y`, formato `image/tiff`.
- Centro aproximado del casco: 412900, 4203050 (EPSG:25830).

## Fases (parar al final de cada una, enseñar resultado y esperar OK)
0. Entorno: repo, CLAUDE.md, visor con datos ficticios, URL para la LAN.
1. Lahiguera real: `fetch.py` + `bake.py`, corregir lo que falle; centro en el casco, calles con nombre, edificios encajados. Nº de edificios, peso de town.bin, capturas aéreas y a pie de calle.
2. LiDAR PNOA (3ª cobertura si está publicada; si no, la anterior; decir qué fichero bajar si es manual): alturas, tejados, árboles. Catastro manda en plantas; alturas actuales de respaldo.
3. Rendimiento: medir antes de optimizar. 60 fps escritorio, ≥30 fps Pixel 9a, <2 MB transferidos; dividir por zonas si hace falta. Los fps los prueba el mantenedor.
4. Iglesia, ayuntamiento y plaza a partir de fotos del mantenedor (pedir las que falten, no inventar fachadas), en módulos separados de bake.py.
5. Notas de corrección, solo en desarrollo: tecla que guarde posición, orientación, edificio, captura y texto.
6. Despliegue: construir y probar la imagen Docker; proponer subdominio y configuración del proxy sin aplicarla.

## Verificación en cada fase
Build sin errores, comprobación de tipos, consola del navegador limpia y capturas revisadas con Playwright. Decir lo que no se haya podido probar.
