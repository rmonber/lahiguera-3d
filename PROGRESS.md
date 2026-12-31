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

## Fase 2 (LiDAR) — hecha
- PNOA-LiDAR 3ª cobertura (2024), 4 ficheros en `pipeline/raw/lidar/` (descarga manual).
- 2.288 de 2.499 volúmenes con altura medida; alero mediano 3,5 / 5,9 / 8,0 m en 1 / 2 / 3 plantas.
- Azoteas planas y tejados inclinados según el desnivel medido (cumbrera: la del lado largo).
- 641 árboles (vegetación alta a menos de 10 m de una calle con nombre). `town.bin` 269 KB (119 KB con gzip).

## Fase 3 (rendimiento) — hecha en móvil
- Medido (build de producción, 22-12): descarga total 257 KB (objetivo < 2 MB); 8 llamadas y 344 mil triángulos en móvil, 11 y 455 mil en escritorio.
- Contador opcional con `?fps`; medición con `tools/medir.mjs`. Producción en :8131 (`compose.prod.yaml`).
- Pixel 9a (22-12, probado por el mantenedor): 60-105 fps a pie, 91 en vista aérea, peor fotograma 25 ms. No hace falta optimizar. Escritorio (23-12, probado por el mantenedor): 60 fps fijos a pie y en vista aérea, peor fotograma 17 ms.

## Fase 5 (notas de corrección) — hecha, adelantada
- En desarrollo (:8130): tecla N o botón «Nota». Marca en amarillo el edificio que se mira y guarda posición,
  orientación, edificio, captura y texto en `web/notas/` (fuera de git). Producción no lo incluye.
- Prueba: `tools/notas-test.mjs`.

## Pendiente
- Fase 4: iglesia, ayuntamiento y plaza (esperando las fotos).

## Fase 6 (despliegue) — hecha
- Publicada el 23-12 en https://lahiguera-3d.rafamb.es (HTTPS con HSTS tras un proxy inverso).
- `compose.prod.yaml`: imagen nginx de solo lectura, límite de memoria y comprobación de salud.
- Cabeceras CSP, nosniff, Referrer-Policy y Permissions-Policy; CSS fuera del HTML.
- Imagen probada en la LAN y en el dominio público: 0 errores en consola, 259 KB de descarga, POST rechazado (405).

## Mejoras al caminar (23-12, publicado)
- Arranque y frenada suaves, paso de 3 m/s y vaivén leve (desactivado con «reducir movimiento»).
- Junto a las fachadas se resbala en cualquier ángulo (antes casi se atascaba): `tools/andar-test.mjs`.
- Ratón sin aceleración del sistema y sin saltos sueltos; joystick visible en táctil.
- Deriva a la derecha avisada por el mantenedor en PC: con teclado no se reproduce (0 m en 6 s); pendiente de confirmar si era el ratón.

## Cuerpo, mapa, calles, compartir y ambiente (23-12, publicado)
- Cuerpo en primera persona animado al andar y correr (`tools/cuerpo-test.mjs`).
- Minimapa y plano con salto, buscador de calles y enlace `?p=este,norte,giro,inclinación,aérea`.
- Farolas de noche, aceras y 17.113 árboles del campo medidos con LiDAR (`town.bin`: 352 KB, 181 KB con gzip).
- Probado en navegador sin GPU (`tools/mejoras-test.mjs`). Imagen de ensayo: 325 KB de descarga; a pie 94 llamadas y 731 mil triángulos en PC, 46 y 456 mil en móvil. Faltan los fps con estas mejoras en el PC y el Pixel 9a.

## Rendimiento, salto y zoom del mapa (23-12, publicado)
- El código no limita los fps: el navegador va al refresco de la pantalla.
- Pueblo, terreno, aceras y árboles en parcelas de 250 m; nada más allá de la niebla; sombras y minimapa solo se
  recalculan si algo cambia. Triángulos a pie: PC 731 → 407 mil, móvil 456 → 229 mil; llamadas: 94 → 139 y 46 → 110.
- Salto (Espacio o botón, unos 60 cm). Mapa con zoom, arrastre y nombres de calle.
- Faltan los fps en equipos reales. Ojo: un terreno sin vértices pasa la comprobación de tipos y de consola;
  mirar siempre las capturas.

## Cruceta, tercera persona y menú (23-12, publicado)
- Cruceta en primera persona; tercera persona (T o botón) con cámara que se acerca ante las fachadas.
- Menú con Esc o botón: ajustes (guardados en el navegador), controles e información.
- Probado con `tools/menu-test.mjs`. Sin probar: el Esc con el ratón capturado (el navegador sin pantalla no lo captura).

## Personaje y vestuario (23-12, publicado)
- Figura rehecha: torso con forma, hombros unidos a los brazos, cara, manos y zapatillas.
- Menú → Mi personaje: nombre, peinado y colores de piel, pelo y ropa; se guarda solo en el navegador (no hay
  multijugador: el nombre no lo ve nadie más). Probado con `tools/personaje-test.mjs`.

## Presentación de primera visita (23-12, publicado)
- Creador, colaboración y datos; después el vestuario y «¡A jugar!». Se puede saltar y volver a ver desde el menú.
- El botón de la vista aérea dice «Volver a pie» cuando estás arriba. Probado con `tools/intro-test.mjs`.

## Móvil despejado, sonido, app y modo foto (23-12, publicado)
- En móvil quedan vista aérea, cámara, sonido y menú; hora, calles y compartir pasan al menú.
- Sonido sintetizado (pasos, pájaros, grillos, campanadas a las horas), con botón para silenciar y volumen.
- PWA: manifiesto, iconos y `sw.js`; probado sin conexión contra la imagen de producción (`tools/pwa-test.mjs`).
- Modo foto (menú o P): la imagen lleva la calle y la atribución. Probado con `tools/extras-test.mjs`.
- Sin probar en móviles reales: cómo suena, el aviso de instalación y compartir la foto.

## Cielo real y meteorología (23-12, publicado)
- Sol, Luna con fase y 1627 estrellas en su sitio (frente a JPL Horizons: acimut y Luna por debajo de 0,7°).
- Nubes, lluvia, tormenta, nieve y niebla según Open-Meteo, o a mano en Menú → Ajustes → Tiempo.
- Botón de hora: real, mediodía, atardecer y noche (siempre el cielo de hoy).
- Probado con `tools/cielo-test.mjs`, `tools/luna-test.mjs` y la imagen de producción. Sin probar: fps en el móvil
  con nubes o lluvia, y los relámpagos y el trueno a ojo y oído.

## Pisadas según el suelo (23-12, publicado)
- Calzada, acera y tierra suenan distinto; con lluvia chapotean. Más pájaros en el campo que entre casas.
- Los caminos y sendas de OSM se pintan ahora de tierra (antes, asfalto) y no llevan aceras ni farolas.
- Probado con `web/test/suelo.mjs` y `tools/suelo-test.mjs`. Falta juzgar de oído cómo suenan.

## Fachadas con más vida (23-12, publicado)
- Rejas, balcones, persianas, alféizares, zócalos con remate, alero, puertas de colores y portones. Todo aproximado.
- Solo en paredes que dan a calle; lo menudo, a menos de 110 m y nunca desde el aire. `tools/calle-test.mjs`.

## Vida en las calles (23-12, publicado)
- 84 coches aparcados (eran 140; frenan como una pared), 30 gatos que huyen, golondrinas y chimeneas con humo.
- Golondrinas de marzo a septiembre y humo de noviembre a marzo; Menú → Ajustes → Estación. `tools/vida-test.mjs`.

## Vehículos (23-12, publicado)
- Bicicleta, ciclomotor tipo Derbi Variant y todoterreno tipo Santana (tecla E o botón «Vehículo»), con su
  conducción, postura del personaje en 1ª y 3ª persona y sonido de motor o carraca.
- Probado con `tools/vehiculos-test.mjs`: avanzan, giran, frenan y no atraviesan paredes; 0 errores.
- Bici y ciclomotor sin marcha atrás (parados se giran empujando); solo el todoterreno la tiene.
- Sin probar: el tacto al conducir, el sonido del motor y los fps en móvil y ordenador con todo lo nuevo.

## Menús con controles propios (23-12, publicado)
- Desplegables, interruptores, barras, apartados y enlace para compartir propios, sin los del navegador.
- Probado con `tools/controles-test.mjs`, `menu-test`, `personaje-test` y `extras-test`.
- El mantenedor ha instalado la PWA en el móvil: unos 100 fps de media.

## Pantallas apaisadas y tablet (23-12, publicado)
- Móvil en horizontal: «Saltar» ya no tapa «Menú», botones en dos columnas, menú y presentación a lo ancho y mapa
  a toda la altura. Minimapa más grande en tablet.
- `tools/responsive-test.mjs` (2 de PC, 4 de móvil y 2 de tablet): sin solapes ni botones fuera de la pantalla.
- Sin probar en una tablet real ni en el móvil en horizontal.

## Guardado en el dispositivo (23-12, publicado)
- Además de ajustes y personaje, se guardan la hora elegida y el último sitio y mirada (se aparece a pie).
- Probado con `tools/guardado-test.mjs`.

## Plazas, parques y sitios con nombre (26-12, publicado)
- `fetch.py` descarga aparte `raw/poi.json` (parques, pistas, piscinas, mobiliario y sitios de OSM);
  `bake.py` mete 76 sitios en `town.bin` (359 KB).
- Los parques tienen sus árboles medidos con LiDAR (733 árboles en total, antes 641) y dejan de contar como olivar.
- Pistas con líneas, porterías, canastas y redes; piscinas; columpios y tobogán; bancos y fuentes.
- 19 sitios con rótulo (en la fachada o en un poste), en el buscador y marcados en el mapa.
- Probado con `tools/sitios-test.mjs`: capturas revisadas y consola sin errores. Sin probar: fps en equipos reales.
- Coste a pie frente a producción: PC 226 → 239 llamadas y 519 → 550 mil triángulos; móvil 191 → 201 y 331 → 362 mil.
- Pendiente del mantenedor: confirmar en qué pared va cada rótulo y si falta o sobra algún sitio.

## Números de portal (26-12, publicado)
- `fetch.py` descarga también `address.gml` del Catastro; `bake.py` mete 1.065 portales de 46 calles en `town.bin` (382 KB).
- Las puertas se ponen en su portal, con la placa del número al lado, y se puede buscar «calle y número».
- Nombres: el de OpenStreetMap si coincide; si no, el del Catastro con las abreviaturas desplegadas.
- Probado con `tools/portales-test.mjs`: 6 búsquedas, capturas revisadas y consola sin errores. Sin probar: fps.
- Los volúmenes sin ningún portal conservan la puerta colocada a ojo.

## Sol y Luna al salir y ponerse (26-12, publicado)
- Frente a JPL Horizons (25 a 27-12, minuto a minuto): error máximo de 0,31° en la Luna y 0,00° en el Sol.
- Se añade la refracción (antes salían unos 5 min tarde) y los discos ampliados asoman cuando lo hace el borde real.
- Las nubes altas pesan menos, para no tapar la Luna con un velo de cirros.
- Capturas con el reloj fijado: `tools/astros-test.mjs`.
- No se modelan los cerros lejanos (más de 750 m): en la realidad pueden retrasar unos minutos la salida.

## Texturas, época y uso de los edificios (28-12, publicado)
- Cal, piedra, teja, chapa, asfalto, baldosa, tierra y hormigón generados al arrancar: no se descarga nada y no hay
  triángulos ni llamadas de más (PC a pie: 242 llamadas y 545 mil triángulos; producción, 242 y 550 mil).
- `fetch.py` guarda también `building.gml`; `bake.py` añade `bYear` y `bUse` (2.498 y 2.495 de 2.499 volúmenes;
  1,7 KB más con gzip). El resto de `town.bin` sale idéntico.
- Antes de 1950, casas encaladas con madera y rejas; desde 1980, enfoscado, zócalo de piedra, persianas y cochera.
  Naves (más de 150 m²) con portón alto y cubierta de chapa; los «industriales» pequeños, como cocheras y almacenes.
- Capturas con `tools/texturas-test.mjs` (PC, móvil y noche; vale contra producción para comparar): 0 errores.
- `notas-test` y `sitios-test` no terminan a tiempo sin GPU, ni con esta versión ni con la anterior; sin errores de consola.
- Arranque: unos 0,3 s más de cálculo en el servidor de pruebas. Sin probar: fps y arranque en el Pixel 9a.

## Color real de los tejados y luz de farolas (28-12, publicado)
- `fetch.py` baja la ortofoto PNOA (4 imágenes, 25 cm/píxel) y `ortho.py` saca el color dominante de cada tejado:
  2.483 de 2.499. Corrige 1,5 m de desfase con el Catastro. A la web solo va un color por volumen (1,5 KB con gzip).
- `lamplight.ts`: mapa de luz de las farolas, tapado por las casas, sobre suelo, fachadas, coches y personas; sustituye
  a las manchas del suelo. Sin focos: de noche, una lectura de textura más por píxel; de día, nada.
- Las farolas que no caben en su acera se ponen en la de enfrente. Su posición sigue siendo inventada.
- Arranque: unos 0,3 s más (medido sin GPU en el servidor). Sin probar: fps de noche en el Pixel 9a.

## Plaza del 1 de Mayo (28-12, publicado)
- OSM la define como superficie (`area=yes`) y se trataba como una calle que rodeaba un solar. Ahora las plazas van en
  `places` (k = `square`) y su contorno se queda con ancho 0, para los nombres y las fachadas.
- `plaza.ts`: enlosado medido en la ortofoto (1,68 m; 13° y 10°), 18 árboles, 14 bancos, 4 jardineras, pérgola y farola
  central de 5 m (altura de LiDAR; que sea una farola es una deducción).
- Pendiente del mantenedor: qué hay en el centro, el borde sur (parece un murete ondulado) y colores reales.

## Fachadas locales (23-12, publicado)
- `web/src/lib/locales.ts` permite sustituir una pared generada por una modelada a mano en `web/src/privado/`
  (fuera de git; si la carpeta existe al construir, va en la web). Delante de ellas no se ponen farolas ni coches, y el alero queda
  paralelo a la fachada.

## Plaza en dos niveles, frente y escudo (29-12, publicado)
- Según el mantenedor, la plaza es llana: `plaza-floor.ts` pone la grande a una cota, cinco peldaños de ladrillo hasta
  la pequeña (también llana) y escaleras de piedra a la calle de atrás. El suelo llega hasta las fachadas y todos los
  bordes llevan frente de ladrillo. `Town.floor` manda sobre el terreno, que además se rebaja bajo la plaza.
- `plaza-front.ts`: pilares y muro a Ramón y Cajal donde marca la ortofoto, tres escalinatas con arco de forja, reja,
  paneles con el escudo oficial (`web/public/escudo.png`), dos farolas y barandillas. El aspecto sale de Street View,
  sin copiar imágenes.
- Aproximado: cotas, anchos y sitio exacto de las escaleras traseras, pretiles, tramos de muro que cierran con las
  casas, forja y paneles (sin su texto).
- El mantenedor confirma que lo del centro es una farola. Probado en `tools/plaza-test.mjs`.

## Calle Amargura modelada a mano (29-12, publicado)
- Primer intento (solo cambiar colores) rechazado por el mantenedor: no se parecía. Rehecha en `amargura.ts`.
- Trece fachadas con sus huecos, rejas, balcones, zócalos y recercos en el sitio en que están en las fotos de fachada del
  Catastro (2015; se quedan en `pipeline/raw/fachadas/` del servidor, fuera de git y de la web). Entran por `LOCALES`.
- El nº 8 no salía: el Catastro no trae su cuerpo principal. Se añade con `Town.addBuilding`. Se quita un árbol que no existe.
- Adoquín gris con cintas amarillentas, aceras de baldosa y tapias con colisión (nº 1, 1D y solar del 4).
- Escalinata de Canalejas a Ramón y Cajal según 4 capturas de Street View del mantenedor: peldaños anchos de adoquín con
  bordillo gris en todo el centro, barandilla en medio y acera lisa en rampa a cada lado. La cota va por `Town.floor`.
- Casa blanca de la esquina con Canalejas: el Catastro solo trae parte; se alarga hasta el cruce, con zócalo de piedra,
  tejado de un agua, placas solares y su puerta. Y la casa de abajo, con azulejo granate a Ramón y Cajal.
- Aproximado: medidas a ojo; número de peldaños (unos 20) y altura de cada uno; la fachada a Ramón y Cajal salvo su extremo
  derecho. Sin hacer: nº 3 y las casas de la acera oeste entre Canalejas y la tapia, que siguen siendo genéricas.
- Las fotos y capturas del mantenedor mandan siempre sobre esto. Pruebas: `tools/amargura-test.mjs`, `tools/calle-real-test.mjs`.

## Calles sin baches ni rampas (29-12, publicado)
- Causa: la malla del MDT es de 5 m, más ancha que las calles, y mezclaba la calzada con los solares de al lado.
- `pipeline/streets.py`: rasante de cada vial con los puntos de suelo (clase 2) del LiDAR sobre la calzada (6.276 de 6.333
  puntos medidos), suavizada y continua en los cruces. Va en `town.bin` (`roadZn`, `roadZ`); el resto no cambia.
- `web/src/lib/rasante.ts`: calles llanas de lado a lado; la malla se afina a 1,25 m solo por donde pasan.
- Medido en 110 tramos (`tools/baches-test.mjs`): 19 pasan del 8 % de ladeo (casi todos en cruces con cuesta) y 4 tienen
  ondas de más de 0,3 m. Con otra medida parecida, antes eran 107 y 95 de 127. Queda el paso bajo la carretera, en las afueras:
  el túnel no se modela.
- Cuesta más: de 574 a 836 mil triángulos en la vista de `calle-test`. Sin medir en el móvil.
- Pendiente: aceras generadas que se cruzan en algunos cruces (San Juan con Huerta Caniles).
- Pruebas largas repartidas por partes: `plaza-test`, `portales-test` y `baches-test` (`1/2`, `2/2`), `vehiculos-test` (1-5), `vida-test` (estación).

## Tapias macizas (29-12, publicado)
- El mantenedor vio la tapia del 1D hueca: eran dos caras sueltas separadas 40 cm, sin cantos. Ahora son macizas, de un
  ladrillo (12 cm; 18 la enfoscada), con remate, cantos y esquinas unidas. Se rehacen las tres de Amargura.
- La del 1D dobla la esquina y cierra el solar por Blas de Otero hasta la casa de al lado, con su puerta metálica: confirmado
  con la foto de fachada del Catastro y la ortofoto. Altura y sitio exacto de la puerta, a ojo.
- No hay más tapias de este tipo: el resto de muros son volúmenes cerrados del Catastro o el frente macizo de la plaza.
- Las farolas ya no se ponen al otro lado de una pared o tapia (una quedaba dentro del solar).
- Prueba: `tools/tapias-test.mjs`.

## Menos coches aparcados (29-12)
- De 140 a 84, y ninguno donde no queden al menos 4,6 m libres a su lado: las calles estrechas se quedan sin coches.
  El paso más justo junto a uno sube de 1,4 a 5,7 m. Prueba: `tools/coches-test.mjs`.
- Publicado junto con Amargura, las calles sin baches y las tapias.

## Efectos realistas (publicado el 29-12)
- `web/src/lib/realismo.ts`: relieve, rincones en sombra, tono ACES suavizado, cristales, coches y piscinas que reflejan el
  cielo, suelo mojado con charcos al llover, hojas a contraluz, lejanía con luz del Sol y halo de farolas; nubes con
  sombras en `sky.ts`. Todo en la pasada que ya había, sin descargas. Interruptor en el menú.
- Descartados por caros en el móvil: reflejos planos (dibujar el pueblo dos veces) y desenfoque de movimiento.
- Coste por imagen, sin GPU: entre -2 y +6 % (`tools/realismo-test.mjs`, argumento `coste`). Sin medir en el móvil.
- Para compensar: la malla fina vuelve a ser gruesa donde el suelo ya es plano y no se dibuja bajo las casas; de 835 a 710 mil
  triángulos en `calle-test`, con las mismas cifras de baches.

## Brillo de los materiales (publicado el 29-12)
- `pulir()` en `realismo.ts`: puertas barnizadas, rejas, portones, farolas y tejados de chapa con brillo de metal, azulejos,
  mármol y placas de portal pulidos, y persianas satinadas. Destello del Sol solo donde da, y cielo reflejado borroso.
- Donde una malla junta hierro, madera y paredes (plaza, Amargura, balcones), solo brilla lo oscuro. Aproximado: no es dato.
- Los vehículos propios reflejan el cielo como los coches aparcados.

## Mando de PlayStation o Xbox (publicado el 29-12)
- `web/src/lib/gamepad.ts`: andar, mirar, correr, saltar, vehículos con gatillos, menús, mapa (mira en el centro) y modo foto.
  Botones en Menú → Controles; al conectarlo cambia la ayuda del pie. Sin escribir en los cuadros de texto.
- Probado con un mando simulado (`tools/mando-test.mjs`); con uno real, pendiente del mantenedor. Algún navegador solo da
  acceso a los mandos con HTTPS.

## Negocios del pueblo (29-12, publicado)
- `web/src/lib/negocios.ts`: lista `NEGOCIOS` con los datos de cada uno. De ahí salen la ficha (horario, «abierto ahora» con
  la hora de Lahiguera, cómo llegar, teléfono, redes), el botón «Negocios» con la lista por tipos, la chincheta del mapa, el
  buscador y el aviso al pasar por delante (F, tocar, o ○ / B en el mando). `antes` quita el rótulo antiguo de OpenStreetMap.
- Regla: solo datos confirmados y con permiso del dueño; lo que falta no se enseña. `revisado` sale en la ficha.
- «Abierto ahora» conoce los festivos de fecha fija de Andalucía, no los que cambian de día ni los locales.
- Primera: Farmacia Pilar Lanagrán. Fachada en `web/src/lib/farmacia.ts`, con las fotos del mantenedor (medidas a ojo; las
  fotos no están en el proyecto). Los carteles de medicamentos del escaparate no se reproducen a propósito.
- Horario: de su ficha de Google, pasado por el mantenedor. Pendiente: teléfono y permiso de la farmacia.
- Segundo: Covirán, Gran Vía, 24 (24A en el Catastro). `web/src/lib/coviran.ts`, con capturas del mantenedor (mayo de 2026); lo
  común a las dos fachadas, en `fachada.ts`. El bodegón es un dibujo propio y que el rótulo luzca de noche es supuesto.
  Horario de Google; el cartel de la puerta marcaba el cierre de la tarde a las 20:00. Falta el permiso.
- Casas de los lados del Covirán, en `web/src/lib/vecinas.ts`: la de ladrillo del 24 (porche, terraza y planta alta retirada) y
  la rosa de la esquina (cuerpos volados, medianera de ladrillo y el lateral de la calle Jacinto Benavente). `locales.ts` admite
  ahora `terraza` (sin tejado), `tono` (color del resto de la casa) y `pisos` (volúmenes pegados con la misma pared).
- Decidido por el mantenedor: horario del Covirán, el de Google; persiana, bajada.
- Tercero: Unicaja (agente financiero), Ramón y Cajal, 4. `web/src/lib/unicaja.ts`: el local, la galería en arco, el remate curvo, el
  porche de la vivienda, la casa del 6 y su costado con la cenefa. Con capturas del mantenedor (octubre de 2026); lo que no
  se ve en ellas, de las fotos del Catastro. Horario de Google; el viernes solo salía como festivo (1 de enero) y se ha puesto
  igual que el resto de la semana: por confirmar. Teléfono sin poner: solo está en directorios de terceros.
- `locales.ts` admite `obstaculo` (lo que sale de la pared frena, como el porche) y `despejado` (quita árboles que ya no están:
  delante del banco había uno). Barandillas, rejas y huecos comunes pasan a `fachada.ts`.
- Cuarto: Caja Rural de Jaén, avenida de Andalucía, 53 (número del Catastro). `web/src/lib/caja-rural.ts`: el local, la casa del 51 y
  el edificio de ladrillo de la esquina con sus arcos de herradura. Con capturas del mantenedor (octubre y diciembre de 2026); el
  lado de Pío XII, de una foto del Catastro. Viernes supuesto, como en Unicaja. Teléfono sin poner.
- `arboles` en `locales.ts` añade los que se ven en las fotos y faltan en los datos (el naranjo del 51).
- Luz de los carteles: cada rótulo encendido tiñe de noche la pared y la calle con su color y lleva un halo. Se declara al montar la
  fachada con `luz(x, y, z, color, fuerza)` (`marco`, en `fachada.ts`); `lamplight.ts` lo pinta en un mapa aparte, en color, que solo
  cubre la zona con carteles y que tapan las casas. Sin focos: una lectura de textura más por píxel, solo de noche y en esa zona.
  Las placas de los edificios públicos no lucen. Sin medir: fps de noche en un móvil real.
- Quinto (30-12, publicado): Taller Electromecánico, Cruz del Pozuelo, 15. `web/src/lib/taller.ts`: la nave con su remate
  escalonado, los dos carteles y el portón rojo, la casa de los arcos con su verja y la tapia del solar. Con capturas del mantenedor
  (octubre de 2026); el ala del garaje y el largo de la tapia, de las fotos y los lindes del Catastro. Supuesto: el muro del fondo
  de la tapia. Teléfono y horario, pasados por el mantenedor. Los carteles son lonas impresas: no lucen de noche.
- Sexto (30-12, publicado): Bar Los Cazadores, «Bar Carapapa», Cruz del Pozuelo, 31. `web/src/lib/carapapa.ts`: la casa de
  los tres arcos, el porche de teja (se puede entrar), la escalera, el toldo, las mesas y sillas, la farola y la nave blanca del 29.
  Con capturas del mantenedor (octubre de 2026) y la foto de fachada del Catastro de la nave (2022). Sin horario ni teléfono: faltan.
  No tiene rótulo en las fotos y no se le pone. Supuesto: la luz de dentro por la noche y el largo de la tela verde del solar.
- Séptimo (30-12, publicado): Panadería Los Niños, Ramón y Cajal, 6, en el portal de la casa. `web/src/lib/panaderia.ts`:
  la fachada del 6 rehecha (antes en `unicaja.ts`) con el zaguán abierto y su cancela, y la casa rosa del 8. Con capturas del
  mantenedor (octubre de 2026). Sin cartel en las fotos. Teléfono, del mantenedor; «horno de leña» y «desde 1955», de su tarjeta. Los móviles de la tarjeta no se ponen (personales)
  y la web tampoco (el 30-12 daba error 500). Falta el horario. Supuesto: la luz del zaguán de noche.
- Octavo (30-12, publicado): Bar La Cueva, Ramón y Cajal, 8, en los bajos de la casa alta de la esquina de la plaza.
  `web/src/lib/cueva.ts`: el bar, el rótulo de dos caras, las máquinas de aire, el farol, los balcones, y la señal
  de carga y descarga. Con capturas del mantenedor (octubre de 2026). Horario de Google. El móvil, publicado en Google Maps, ya está en la ficha (31-12, solo en desarrollo).
  Supuesto: que el rótulo luzca. **Falta la segunda entrada**, las escaleras que bajan desde la plaza:
  no hay fotos y en la ortofoto no se ven.
- El Olivo (30-12, publicado), el bar que está encima de La Cueva: `web/src/lib/olivo.ts` rehace el costado de la casa que da a
  la plaza (franjas de ladrillo, huecos con repisa de teja, cuerpo volado) y pone su toldo. Según el mantenedor, en verano no está y en
  invierno se baja entero, como una carpa: sale cerrado de octubre a abril y no sale de mayo a septiembre (meses supuestos). Supuesto
  también: el hueco de paso, el largo hacia el norte y la planta baja. La pérgola sube a 3,5 m y el muro de la calle lleva el panel grande
  de la procesión. Aún sin ficha de negocio: faltan los datos.
- Noveno (30-12, publicado): el estanco, en la Travesía Plaza, y el túnel que sale a la plaza. `web/src/lib/estanco.ts`: el
  estanco, la pared del arco, el túnel abovedado, el costado de la casa a la plaza y la cochera de al lado. Con capturas del
  mantenedor (octubre de 2026). `Fachada.paso` cambia lo que frena al andar, para cruzar una casa; `Fachada.hastial`, pared en pico.
  La calle queda 1 m por encima de la plaza (LiDAR): `plaza-floor.ts` baja un poco dentro del túnel y el resto en una rampa de 8 m; y
  el nivel alto llega ahora hasta las casas al oeste de la jardinera (ortofoto). Supuesto: la fachada a la plaza salvo el arco, el
  rótulo encendido y la cochera a la derecha del portón. Faltan número, horario y teléfono.
- Décimo (31-12, solo en desarrollo): Panadería Hermanos Lijarcio, Blas de Otero, 12. `web/src/lib/lijarcio.ts`: la fachada con
  el rótulo de azulejos, la franja azul, el remate curvo, la portada con pilastras y tejadillo, y las casas de los dos lados.
  Con capturas del mantenedor (octubre de 2026). Horario y teléfono de Google Maps. El rótulo es un dibujo aproximado. Supuesto:
  los huecos de la casa larga más allá del primer balcón.
- El botón de la ficha sale con el negocio que se tiene más de frente, no con el primero de la lista: la panadería y Unicaja están puerta con puerta.
- La ficha admite `apodo` (sale en la ficha, en la lista y en el buscador) y `soloDireccion` (Google Maps no conoce el negocio).
- El botón de la ficha va debajo del minimapa, pequeño y en una línea: en el centro tapaba las fachadas.
- `locales.ts` admite `obstaculos` (varios) y `bombillas` (luz de las farolas que dibuja la propia fachada).
- `locales.ts` admite `libre` (más metros sin farolas ni coches) y `farolas` (las que se ven en las fotos). Las dos del taller: la del
  final de la tapia, por la captura; la de enfrente, por la ortofoto, con sitio aproximado.
- Prueba: `tools/negocios-test.mjs URL [logica|fotos|coviran|vecinas|unicaja|unicaja2|rural|taller|taller2|bar|bar2|pan|pan2|cueva|cueva2|cueva3|cueva4|olivo|olivo2|olivo3|estanco|estanco2|estanco3|lij|lij2|lij3|luces|movil]`.
