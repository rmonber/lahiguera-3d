# Lahiguera 3D

Paseo web en primera persona por el casco urbano, generado con datos abiertos.

**Pruébalo:** https://lahiguera-3d.rafamb.es

## Arranque

```bash
# Visor (town.bin ya trae Lahiguera)
cd web && npm install && npm run dev
# o en contenedor, sin instalar nada: http://localhost:8130
docker compose up

# Datos reales de Lahiguera
cd pipeline
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python fetch.py   # Catastro (edificios, año, uso y portales) + MDT05 + OSM (calles y sitios) -> raw/
python bake.py    # raw/ -> web/public/data/town.bin

# Datos reales en contenedor (sin instalar nada)
docker build -t lahiguera-pipeline pipeline
docker run --rm -v "$PWD":/p -w /p/pipeline lahiguera-pipeline sh -c "python fetch.py && python bake.py"

# Producción (nginx en el puerto 8131; PORT=... para cambiarlo)
docker compose -f compose.prod.yaml up -d --build
```

`town.bin` se copia dentro de la imagen: ejecuta `bake.py` antes de construir la imagen. La imagen pone las cabeceras
de seguridad (CSP sin recursos externos ni estilos en línea); el HTTPS y HSTS quedan para el proxy que haya delante.

## Estructura

| Archivo | Qué hace |
|---|---|
| `pipeline/config.py` | Centro, radio y URLs |
| `pipeline/fetch.py` | Descarga; omite lo que ya esté en `raw/` |
| `pipeline/bake.py` | Recentra, limpia, detecta medianeras y puertas, y exporta el binario |
| `pipeline/lidar.py` | Alturas, tejados y árboles desde PNOA-LiDAR (opcional) |
| `pipeline/streets.py` | Rasante de cada calle con los puntos de suelo del LiDAR (o el MDT si no hay) |
| `pipeline/ortho.py` | Color de cada tejado desde la ortofoto PNOA |
| `pipeline/synth.py` | Datos ficticios para pruebas (exige `raw/` vacía; luego `bake.py --demo`) |
| `web/src/lib/places.ts` | Pistas, piscinas, zonas infantiles, bancos, fuentes y rótulos con su nombre |
| `web/src/lib/plaza.ts` | Plaza del 1 de Mayo, modelada a mano sobre la ortofoto |
| `web/src/lib/amargura.ts` | Calle Amargura modelada a mano: fachadas, adoquín, escalones, barandillas y tapias |
| `web/src/lib/plaza-floor.ts` | Sus dos niveles llanos y las escaleras |
| `web/src/lib/plaza-front.ts` | Su frente a Ramón y Cajal: pilares, reja, escudo, arcos y barandillas |
| `web/src/lib/portals.ts` | Placas con el número de portal |
| `web/src/lib/town.ts` | Decodifica; altura, colisiones y nombre de calle |
| `web/src/lib/rasante.ts` | Asienta las calles: llanas de lado a lado, con su rasante, sobre una malla de 1,25 m |
| `web/src/lib/build.ts` | Geometría: muros, tejados, ventanas, suelo y árboles |
| `web/src/lib/facades.ts`, `geo.ts` | Rejas, balcones, persianas, puertas y portones (lo menudo, solo de cerca) |
| `web/src/lib/textures.ts` | Texturas de cal, piedra, teja, chapa y suelos, generadas al arrancar (no se descargan) |
| `web/src/lib/styles.ts` | Aspecto de cada edificio según su año y su uso en el Catastro |
| `web/src/lib/lamplight.ts` | Luz de las farolas sobre calles y fachadas, con sus sombras |
| `web/src/lib/realismo.ts` | Efectos de luz en la misma pasada: tono de cine, rincones en sombra, reflejos, suelo mojado, aire y halo de farolas |
| `web/src/lib/life.ts` | Coches aparcados, gatos, golondrinas y chimeneas con humo |
| `web/src/lib/controls.ts` | Teclado, ratón y táctil; andar y conducir |
| `web/src/lib/gamepad.ts` | Mando de PlayStation, Xbox o compatible |
| `web/src/lib/vehicles.ts` | Bicicleta, ciclomotor (tipo Derbi Variant) y todoterreno (tipo Santana) |
| `web/src/lib/body.ts` | Cuerpo del paseante (primera y tercera persona) |
| `web/src/lib/widgets.ts` | Desplegables propios y barras (sin controles del navegador) |
| `web/src/lib/wardrobe.ts` | Nombre y aspecto del personaje (Menú → Mi personaje) |

El cielo (`sky.ts`, `sun.ts`) pone el Sol, la Luna con su fase y las estrellas donde se ven desde el pueblo
(comprobado con `web/test/astro.mjs` contra NASA JPL Horizons), y `weather.ts` trae el tiempo de Open-Meteo
(o el elegido en el menú). `pipeline/stars.py` genera el catálogo.

Además: sonido ambiente sintetizado (`sound.ts`: pisadas según se pise calzada, acera o tierra, mojadas si llueve, y campanadas a las horas; es ambiente, no dato), modo foto
(`photo.ts`, tecla P) e instalación como app con uso sin cobertura (`pwa.ts`, `public/sw.js`, `manifest.json`).
En móvil, hora, calles y compartir están dentro del menú.

La primera visita muestra una presentación (creador y datos) y el vestuario.
| `web/src/lib/menu.ts`, `prefs.ts` | Menú de ajustes e información; preferencias guardadas en el navegador |
| `web/src/lib/ambient.ts` | Olivos, aceras y farolas |
| `web/src/lib/ui.ts` | Minimapa, buscador de calles y enlace para compartir |
| `web/src/lib/main.ts` | Arranque, luz según la hora y bucle de dibujo |
| `web/src/lib/notes.ts`, `web/notas-plugin.mjs` | Notas de corrección (solo desarrollo) |
| `tools/*.mjs` | Capturas, medición y prueba de las notas con Playwright |

## Qué es dato y qué es invención

- **Dato:** planta de los edificios, número de plantas, año de construcción (los antiguos, redondeados por el Catastro) y uso, número y sitio de cada portal (ahí van las puertas), relieve, calles y sus nombres; dónde están los parques, pistas,
  piscinas, bancos y fuentes, y cómo se llaman los sitios (OpenStreetMap).
- **De la ortofoto PNOA:** el color dominante de cada tejado, corregido de la neblina de la foto. Si es chapa o teja se
  deduce de ese color.
- **Plaza del 1 de Mayo:** enlosado, árboles, bancos, jardineras y pérgola colocados a mano sobre la ortofoto, con alturas
  de LiDAR. Los colores, las formas y que lo del centro sea una farola son aproximados.
- **Medido con LiDAR (2024):** altura de fachada, azotea o tejado inclinado, árboles y olivares.
- **Aproximación por época y uso:** el año y el uso son dato, pero el aspecto que se les da (casa encalada, enfoscado y
  zócalo de piedra, nave de chapa…) es lo habitual de cada época, no cómo es esa casa. Las texturas son dibujadas, no fotos.
- **Aproximación:** forma de los tejados (dos aguas o plano), colores, puertas, ventanas, rejas, balcones, persianas y zócalos. Donde no hay LiDAR, 3 m por planta.
- **Ambiente, no es dato:** aceras y farolas se colocan solas a lo largo de las calles con nombre; la especie
  de los árboles del campo (olivo) se da por supuesta. El color y las líneas
  de las pistas, el mobiliario y en qué pared va cada rótulo son aproximados. Coches, gatos, golondrinas (marzo a septiembre) y
  humo (noviembre a marzo) son inventados; la estación se puede cambiar en el menú. Los vehículos son modelos
  aproximados, sin logotipos.

## Controles

- **Escritorio:** clic para mirar, WASD o flechas para caminar, Mayús para correr, V para la vista aérea, M para el mapa, F para la ficha de un negocio,
  B para buscar una calle, un portal («ancha 5») o un sitio (ayuntamiento, farmacia, parques…), Espacio para saltar,
  T para la tercera persona, E para subir a un vehículo o bajar y Esc para el menú.
- **Táctil:** mitad izquierda para caminar (a fondo, corre), mitad derecha para mirar, botones «Saltar» y «Vehículo».
- **Mando de PlayStation o Xbox:** conectado por cable o Bluetooth; basta pulsar un botón. Palancas para andar y mirar, R2/RT corre
  (al volante acelera, y L2/LT frena), ✕/A salta, □/X vehículo, △/Y tercera persona. También maneja menús, mapa y modo foto
  (`gamepad.ts`; todos los botones, en Menú → Controles). Los navegadores pueden exigir HTTPS.
- **Al volante:** adelante acelera, atrás frena (solo el todoterreno da marcha atrás), a los lados tuerce y Mayús corre más.
- **Mapa:** toca un punto para ir allí; rueda, pellizco o +/− para acercar y arrastra para moverte. **Compartir:** copia un enlace que abre la web donde estás.

## Lo que se guarda

Ajustes, hora elegida, nombre y aspecto del personaje, y el último sitio donde estabas. Todo queda solo en ese
navegador o dispositivo (`localStorage`); no hay cuentas ni servidor.

## Pantallas

Funciona en PC, móvil y tablet, en vertical y en horizontal. En móvil apaisado (menos de 500 px de alto) los
botones van en dos columnas y el menú, la presentación y el mapa se reparten a lo ancho. Se comprueba con
`tools/responsive-test.mjs`.

## Rendimiento

Añade `?fps` a la dirección para ver el contador. Medido en diciembre de 2026: 257 KB de descarga total y
60-105 fps en un Pixel 9a (unos 100 de media con la app instalada) y 60 fps fijos en ordenador.

Los efectos de `realismo.ts` se apagan en Menú → «Efectos realistas» (y con la calidad baja). Comparativas y coste:
`tools/realismo-test.mjs`.

## Estado y siguientes pasos

El detalle está en [PROGRESS.md](PROGRESS.md). Queda modelar la iglesia, el ayuntamiento y la plaza a partir de
fotos. Para colaborar, lee [CONTRIBUTING.md](CONTRIBUTING.md).

## Añadir un negocio
En `web/src/lib/negocios.ts`, una entrada en `NEGOCIOS`: nombre, tipo, calle y número, punto medio de la fachada (`at`), hacia
dónde mira (`hacia`) y, si se saben, horario, teléfono, redes y cómo lo llama la gente (`apodo`). Solo datos confirmados; los teléfonos publicados en Google Maps se ponen sin pedir permiso. La fachada
modelada es opcional: ver `farmacia.ts` y añadirla a `LOCALES` en `locales.ts`.

## Notas de corrección (solo en desarrollo)
Con `docker compose up`, pulsa **N** (o el botón «Nota») mirando lo que esté mal y escríbelo. Se guardan posición,
orientación, edificio, captura y texto en `web/notas/` (fuera de git). La versión de producción no lo incluye.

## LiDAR (opcional)
La descarga es manual: en el [Centro de Descargas del CNIG](https://centrodedescargas.cnig.es/CentroDescargas/lidar-tercera-cobertura)
baja `PNOA-2024-AND-{412,413}-{4203,4204}-H30-NPC01.laz` (~232 MB) a `pipeline/raw/lidar/` y ejecuta `bake.py`.
Sin esos ficheros se usan las plantas del Catastro x 3 m y los árboles de OpenStreetMap.

## Atribución (no la quites del pie)

Dirección General del Catastro · MDT05, PNOA-LiDAR y ortofoto PNOA CC BY 4.0 scne.es · colaboradores de OpenStreetMap (ODbL) · Tiempo: Open-Meteo.com (CC BY 4.0)

## Licencia

Código y modelos propios: [PolyForm Noncommercial 1.0.0](LICENSE.md). Puedes usarlo, probarlo, modificarlo y compartirlo **sin fines comerciales**, conservando la licencia y el aviso de autoría. Para un uso comercial hace falta permiso del autor.

La licencia no cubre los datos ni las bibliotecas de terceros, que mantienen sus propias condiciones:

| Qué | Licencia o condiciones |
|---|---|
| Edificios: Catastro | CC BY 4.0, citando a la Dirección General del Catastro |
| Relieve, LiDAR y ortofoto: MDT05, PNOA-LiDAR y PNOA (IGN) | CC BY 4.0 |
| Calles: OpenStreetMap | ODbL: citar, y lo derivado de sus datos se comparte con la misma licencia |
| Tiempo: [Open-Meteo](https://open-meteo.com/en/terms) | Datos CC BY 4.0; el servicio gratuito es **solo para uso no comercial** |
| Estrellas: [d3-celestial](https://github.com/ofrohn/d3-celestial) | BSD-3 (`web/public/data/stars-LICENSE.txt`) |
| three.js y Astro | MIT |

Los sonidos, el icono, el personaje y los cálculos del Sol y la Luna son propios.
El escudo de Lahiguera (`web/public/escudo.png`) es de MiguelAngel fotografo, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Escudo_de_Lahiguera.svg), CC BY-SA 3.0.
