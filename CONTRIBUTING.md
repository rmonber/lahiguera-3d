# Cómo colaborar

Las mejoras son bienvenidas. Todo cambio entra por pull request y lo revisa el mantenedor antes de aceptarlo.

1. Para cambios grandes, abre antes una issue y cuéntalo.
2. Haz un fork y una rama; un pull request por tema.
3. Antes de enviarlo, en `web/`: `npm ci && npm run check && npm run build`.
4. Si cambia algo visible, adjunta capturas (escritorio y móvil).
5. Actualiza en el mismo pull request los `.md` afectados (README, PROGRESS).

## Normas
- No inventes datos ni fachadas: cada cosa del pueblo debe salir de una fuente abierta o de una foto real.
- Mantén en el pie la atribución a Catastro, IGN y OpenStreetMap.
- Fotos propias o con permiso, sin personas reconocibles ni matrículas.
- No subas `pipeline/raw/`, claves ni datos personales.
- Objetivo de rendimiento: 30 fps o más en un móvil de gama media y menos de 2 MB transferidos.

## Licencia de las aportaciones
Al enviar un pull request aceptas que tu aportación se publique con la misma licencia del proyecto ([PolyForm Noncommercial 1.0.0](LICENSE.md)) y confirmas que tienes derecho a aportarla.
