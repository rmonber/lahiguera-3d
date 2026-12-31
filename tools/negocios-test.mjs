// Negocios: ficha, lista, botón al pasar por delante, mapa, tecla y horario. Uso: node negocios-test.mjs URL [logica|fotos|coviran|vecinas|unicaja|unicaja2|rural|taller|taller2|bar|bar2|pan|pan2|cueva|cueva2|cueva3|cueva4|olivo|olivo2|olivo3|estanco|estanco2|estanco3|lij|lij2|lij3|luces|movil]
import { chromium } from 'playwright';
const [url, part = 'logica'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const movil = part === 'movil';
const c = await b.newContext(movil ? { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true } : { viewport: { width: 960, height: 640 } });
await c.addInitScript((h) => localStorage.setItem('lahiguera-ajustes', JSON.stringify({ welcomed: true, sound: false, weather: 'despejado', hour: h })), 1);
c.setDefaultTimeout(15000);
if (part === 'olivo2') await c.clock.setFixedTime(new Date('2026-07-15T12:00Z'));
const p = await c.newPage(), errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
let bad = 0;
const ok = (what, cond, extra = '') => { if (!cond) bad++; console.log(cond ? 'ok   ' : 'FALLO', what, extra); };
await p.goto(url); await p.waitForSelector('#loading', { state: 'detached', timeout: 120000 });
const sitio = (e, n, he, hn, pitch = 0.1) => p.evaluate(([e, n, he, hn, q]) => window.walker.goTo(e, n, Math.atan2(-(he - e), hn - n), q), [e, n, he, hn, pitch]);
const foto = async (name) => { await p.waitForTimeout(2500); await p.screenshot({ path: `out/negocio-${name}.png`, timeout: 90000 }); };

if (part === 'luces') {
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(58.6, -46.5, 60.9, -54.5, 0.06); await foto('luz-farmacia');
  await sitio(150.5, 46.5, 146.4, 37.5, 0.04); await foto('luz-coviran');
  await sitio(121.6, -35.5, 119.6, -25, 0.04); await foto('luz-unicaja');
  await sitio(144.5, -20.6, 148, -29.6, 0.04); await foto('luz-rural');
} else if (part === 'vecinas') {
  await sitio(148, 50, 146.5, 38, 0.24); await foto('vec-frente');
  await sitio(158, 45.5, 151.5, 38, 0.18); await foto('vec-24');
  await sitio(153, 47, 138, 37, 0.28); await foto('vec-rosa');
  await sitio(119, 25.5, 131, 29.5, 0.24); await foto('vec-lado');
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(153, 47, 142, 37, 0.25); await foto('vec-noche');
} else if (part === 'taller') {
  ok('la verja y la tapia frenan', await p.evaluate(() => window.town.blocked(392, -175.3, 0.3) && window.town.blocked(413, -183.2, 0.3) && !window.town.blocked(401.7, -180.7, 0.4)));
  await sitio(399.2, -187.6, 402, -179.2, 0.16); await foto('tal-frente');
  await sitio(396.4, -181, 400.5, -178.6, 0.2); await foto('tal-izquierda');
  await sitio(412.6, -188.4, 407.5, -181, 0.14); await foto('tal-derecha');
} else if (part === 'taller2') {
  await sitio(388.2, -180.2, 391.6, -173.4, 0.3); await foto('tal-casa');
  await sitio(396.6, -183, 392.6, -173.5, 0.2); await foto('tal-verja');
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(399.2, -187.6, 402, -179.2, 0.16); await foto('tal-noche');
} else if (part === 'bar') {
  ok('se entra al porche y los muros frenan', await p.evaluate(() => !window.town.blocked(471, -204.6, 0.3) && window.town.blocked(477.2, -208.3, 0.3) && window.town.blocked(468.8, -204.9, 0.2)));
  await sitio(480.6, -214.4, 474.2, -205.6, 0.2); await foto('bar-derecha');
  await sitio(469.6, -212.6, 471.2, -203.2, 0.18); await foto('bar-frente');
  await sitio(465.2, -207.8, 473.4, -207, 0.18); await foto('bar-izquierda');
} else if (part === 'bar2') {
  await sitio(462, -212.6, 465, -203.5, 0.12); await foto('bar-nave');
  await sitio(476, -214.5, 473.4, -204, 0.16); await foto('bar-entero');
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(476, -214.5, 473.4, -204, 0.16); await foto('bar-noche');
} else if (part === 'pan') {
  await sitio(115.9, -36.2, 114, -29.6, 0.24); await foto('pan-frente');
  await sitio(114.4, -33.2, 113.9, -29.6, 0.02); await foto('pan-portal');
  await sitio(105.6, -35.6, 111.2, -30.4, 0.3); await foto('pan-ocho');
} else if (part === 'pan2') {
  await sitio(121.4, -33.6, 112, -30.4, 0.24); await foto('pan-derecha');
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(115.9, -36.2, 114, -29.6, 0.2); await foto('pan-noche');
} else if (part === 'lij') {
  await sitio(-288.6, -37.6, -292.9, -31.8, 0.3); await foto('lij-frente');
  await sitio(-286.8, -30.6, -295.5, -34, 0.22); await foto('lij-derecha');
} else if (part === 'lij2') {
  await sitio(-297.8, -40.4, -297.6, -35, 0.3); await foto('lij-izquierda');
  await sitio(-281.2, -32.2, -283.6, -25.6, 0.24); await foto('lij-larga');
} else if (part === 'lij3') {
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(-288.6, -37.6, -292.9, -31.8, 0.28); await foto('lij-noche');
} else if (part === 'estanco') {
  // Se cruza de la calle a la plaza sin tocar pared ni dar un salto, y la casa sigue frenando a los lados.
  const paso = await p.evaluate(() => { let y = window.town.height(56.5, 4.2), salto = 0, choca = 0; for (let k = 0; k <= 38; k++) { const d = -2.5 + k * 0.25, e = 59.35 + 0.9664 * d - 0.2569 * 1.02, n = 3.45 + 0.2569 * d + 0.9664 * 1.02, h = window.town.height(e, n); if (window.town.blocked(e, n, 0.35)) choca++; if (k) salto = Math.max(salto, Math.abs(h - y)); y = h; } return { salto, choca }; });
  ok('el túnel se cruza andando', !paso.choca && paso.salto < 0.12, JSON.stringify(paso));
  ok('la casa frena', await p.evaluate(() => window.town.blocked(61, 7.2, 0.3) && window.town.blocked(61, 2.6, 0.3) && window.town.blocked(57.4, 2.7, 0.3)));
  await sitio(56.2, 8.2, 57.4, 3, 0.16); await foto('est-frente');
} else if (part === 'estanco2') {
  await sitio(50.2, 4.2, 59, 5.5, 0.16); await foto('est-calle');
  await sitio(72.6, 1.4, 64.3, 5.4, 0.04); await foto('est-plaza');
} else if (part === 'estanco3') {
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(54.6, 7, 59.2, 3.4, 0.14); await foto('est-noche');
} else if (part === 'cueva') {
  await sitio(105.4, -40, 104.1, -32.5, 0.3); await foto('cue-frente');
  await sitio(97.6, -38.6, 103.6, -32.8, 0.3); await foto('cue-izquierda');
} else if (part === 'olivo') {
  await sitio(92.5, -40.2, 100.2, -32.6, 0.3); await foto('oli-esquina');
} else if (part === 'olivo3') {
  await sitio(88.6, -40.6, 98, -30.5, 0.28); await foto('oli-arco');
} else if (part === 'olivo2') { // en julio, sin toldo
  await sitio(92.5, -40.2, 100.2, -32.6, 0.3); await foto('oli-verano');
} else if (part === 'cueva4') {
  await sitio(110.6, -35.8, 103.4, -32.4, 0.32); await foto('cue-derecha');
} else if (part === 'cueva3') {
  await sitio(88, -27, 100, -27, 0.1); await foto('cue-plaza');
} else if (part === 'cueva2') {
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(107.4, -39, 103.6, -32.5, 0.22); await foto('cue-noche');
} else if (part === 'rural') {
  await sitio(146.8, -21.6, 147.6, -29.6, 0.2); await foto('rur-frente');
  await sitio(142.6, -23.6, 148.4, -29.4, 0.26); await foto('rur-derecha');
  await sitio(155.4, -24.2, 146.5, -30.4, 0.3); await foto('rur-izquierda');
  await sitio(134.6, -27, 141.6, -32.2, 0.36); await foto('rur-esquina');
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(146.8, -21.6, 147.6, -29.6, 0.2); await foto('rur-noche');
} else if (part === 'unicaja') {
  ok('el porche frena', await p.evaluate(() => window.town.blocked(122.6, -25.7, 0.3) && !window.town.blocked(119.4, -29, 0.4)));
  await sitio(120.6, -34.6, 119.9, -25, 0.2); await foto('uni-frente');
  await sitio(115.6, -34.3, 120.8, -25, 0.24); await foto('uni-izquierda');
} else if (part === 'unicaja2') {
  await sitio(124.6, -32.3, 119.4, -25, 0.24); await foto('uni-derecha');
  await sitio(118.5, -36, 114.2, -29.5, 0.36); await foto('uni-seis');
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(120.6, -34.6, 119.9, -25, 0.2); await foto('uni-noche');
} else if (part === 'coviran') {
  await sitio(147, 45.5, 146.6, 37.5, 0.16); await foto('cov-frente');
  await sitio(150.6, 43, 146.8, 37.5, 0.14); await foto('cov-izquierda');
  await sitio(141.5, 43.5, 147, 37.5, 0.14); await foto('cov-derecha');
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(147, 45.5, 146.6, 37.5, 0.16); await foto('cov-noche');
} else if (part === 'fotos') {
  await sitio(58.6, -48, 60.9, -54.5, 0.16); await foto('frente');
  await sitio(57.9, -50.6, 59.6, -55, 0.1); await foto('entrada');
  await sitio(66.5, -48.8, 60, -55, 0.1); await foto('lado');
  await p.evaluate(() => { for (let i = 0; i < 2; i++) document.getElementById('time').click(); });
  await sitio(58.6, -48, 60.9, -54.5, 0.16); await foto('noche');
} else {
  await p.evaluate(() => { window.pinta = window.renderer.render; window.renderer.render = () => {}; }); // la lógica no necesita dibujar
  await sitio(200, 60, 210, 60); await p.waitForTimeout(500);
  ok('lejos no hay botón', await p.$eval('#cerca', (x) => x.hidden));
  await p.click('#negociosbtn');
  ok('la lista se abre', await p.$eval('#negociosdlg', (d) => d.open));
  const nombres = await p.textContent('#negocioslista');
  ok('salen los diez negocios', nombres.includes('Panadería Hermanos Lijarcio') && nombres.includes('Estanco') && nombres.includes('Farmacia Pilar Lanagrán') && nombres.includes('Covirán') && nombres.includes('Unicaja') && nombres.includes('Caja Rural') && nombres.includes('Taller Electromecánico') && nombres.includes('Bar Los Cazadores') && nombres.includes('Bar Carapapa') && nombres.includes('Panadería Los Niños') && nombres.includes('Bar La Cueva'));
  if (movil) await foto('lista-movil');
  await p.click('.negocio');
  const texto = await p.textContent('#fichacuerpo');
  ok('ficha con dirección y horario', texto.includes('Ramón y Cajal, 23') && texto.includes('09:00–13:30\n17:00–20:00') && texto.includes('sábado'));
  ok('la lista se cierra', !(await p.$eval('#negociosdlg', (d) => d.open)));
  const over = await p.evaluate(() => { const d = document.getElementById('ficha').getBoundingClientRect(), k = document.getElementById('fichacuerpo'); return [d.left >= 0 && d.right <= innerWidth && d.bottom <= innerHeight, k.scrollWidth <= k.clientWidth]; });
  ok('la ficha cabe', over.every(Boolean), over);
  if (movil) await foto('ficha-movil');
  await p.click('.accion:first-child'); await p.waitForTimeout(900);
  const d = await p.evaluate(() => Math.hypot(window.walker.e - 60.92, window.walker.n + 54.55));
  ok('«Ir a la puerta» lleva a la puerta', d < 8, d.toFixed(1));
  ok('aparece el botón', !(await p.$eval('#cerca', (x) => x.hidden)));
  if (movil) { await p.evaluate(() => { window.renderer.render = window.pinta; }); await foto('cerca-movil'); await p.evaluate(() => { window.renderer.render = () => {}; }); }
  const solape = await p.evaluate(() => {
    const a = document.getElementById('cerca').getBoundingClientRect();
    return [...document.querySelectorAll('nav button, #jump, #mapbtn')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top; }).map((x) => x.id);
  });
  ok('el botón no tapa otros', !solape.length, solape);
  ok('el botón va a un lado, en una línea', await p.$eval('#cerca', (x) => { const r = x.getBoundingClientRect(); return r.left < 20 && r.bottom < innerHeight / 2 && r.height < 44; }));
  const nav = await p.$eval('nav', (x) => x.getBoundingClientRect().bottom <= innerHeight);
  ok('los botones caben en pantalla', nav);
  if (movil) await p.click('#cerca'); else await p.keyboard.press('KeyF');
  ok('F o el botón abren la ficha', await p.$eval('#ficha', (x) => x.open));
  ok('delante no ofrece ir', !(await p.textContent('.acciones')).includes('Ir a la puerta'));
  await p.keyboard.press('Escape');
  await sitio(147, 45, 146.6, 37.5); await p.waitForTimeout(500);
  await p.$eval('#cerca', (x) => x.click());
  const cov = await p.textContent('#fichacuerpo');
  ok('ficha del Covirán', cov.includes('Gran Vía, 24') && cov.includes('17:30–19:30') && cov.includes('694 40 50 36') &&
    (await p.$eval('.acciones a[href^="tel:"]', (x) => x.getAttribute('href'))) === 'tel:+34694405036');
  if (movil) await foto('cov-ficha');
  await p.keyboard.press('Escape');
  await sitio(119.7, -31, 118.8, -25); await p.waitForTimeout(500);
  await p.$eval('#cerca', (x) => x.click());
  const uni = await p.textContent('#fichacuerpo');
  await p.keyboard.press('Escape');
  await sitio(146.8, -24, 147.8, -29.5); await p.waitForTimeout(500);
  await p.$eval('#cerca', (x) => x.click());
  const rur = await p.textContent('#fichacuerpo');
  await p.keyboard.press('Escape');
  await sitio(400.6, -184, 402.4, -179.1); await p.waitForTimeout(500);
  await p.$eval('#cerca', (x) => x.click());
  const tal = await p.textContent('#fichacuerpo');
  ok('ficha del taller', tal.includes('Cruz del Pozuelo, 15') && tal.includes('16:30–19:30') && tal.includes('sábado a domingoCerrado') &&
    (await p.$eval('.acciones a[href^="tel:"]', (x) => x.getAttribute('href'))) === 'tel:+34953105343');
  await p.keyboard.press('Escape');
  await sitio(472.6, -211, 473.9, -203.5); await p.waitForTimeout(500);
  await p.$eval('#cerca', (x) => x.click());
  const bar = await p.textContent('#fichacuerpo');
  ok('ficha del bar', bar.includes('Cruz del Pozuelo, 31') && bar.includes('«Bar Carapapa»') && bar.includes('Horario pendiente') && !bar.includes('Teléfono') &&
    (await p.$$eval('.acciones a', (l) => l.some((a) => a.href.includes('destination=Calle%20Cruz%20del%20Pozuelo%2031')))));
  if (movil) await foto('bar-ficha');
  await p.keyboard.press('Escape');
  await sitio(114.9, -33, 114.07, -29.6); await p.waitForTimeout(500);
  await p.$eval('#cerca', (x) => x.click());
  const pan = await p.textContent('#fichacuerpo');
  ok('ficha de la panadería, aunque Unicaja esté al lado', pan.includes('Panadería Los Niños') && pan.includes('Ramón y Cajal, 6') && pan.includes('Horario pendiente') &&
    (await p.$eval('.acciones a[href^="tel:"]', (x) => x.getAttribute('href'))) === 'tel:+34953530211');
  if (movil) await foto('pan-ficha');
  await p.keyboard.press('Escape');
  await sitio(105, -36, 103.94, -32.5); await p.waitForTimeout(500);
  await p.$eval('#cerca', (x) => x.click());
  const cue = await p.textContent('#fichacuerpo');
  ok('ficha de La Cueva', cue.includes('Bar La Cueva') && cue.includes('lunes a juevesCerrado') && cue.includes('viernes19:00–02:00') && cue.includes('domingo12:30–21:00') && cue.includes('dos entradas'));
  if (movil) await foto('cue-ficha');
  await p.keyboard.press('Escape');
  await sitio(-291.4, -34.2, -292.98, -31.88); await p.waitForTimeout(500);
  await p.$eval('#cerca', (x) => x.click());
  const lij = await p.textContent('#fichacuerpo');
  ok('ficha de Lijarcio', lij.includes('Blas de Otero, 12') && lij.includes('lunes a sábado06:00–14:30') && lij.includes('domingoCerrado') &&
    (await p.$eval('.acciones a[href^="tel:"]', (x) => x.getAttribute('href'))) === 'tel:+34953530131');
  ok('ficha de la Caja Rural', rur.includes('Avenida de Andalucía, 53') && rur.includes('lunes a viernes08:30–14:00'));
  ok('ficha de Unicaja', uni.includes('Ramón y Cajal, 4') && uni.includes('lunes a viernes08:30–14:00') && uni.includes('sábado a domingoCerrado'));
  await p.keyboard.press('Escape');
  ok('Escape la cierra', !(await p.$eval('#ficha', (x) => x.open)));
  await p.click('#mapbtn'); await p.waitForTimeout(500);
  // Dónde cae la chincheta: el mapa se abre centrado en los edificios.
  const r = await p.evaluate(() => {
    let w = 1e9, e = -1e9, s = 1e9, n = -1e9;
    for (const b of window.town.buildings) for (let i = 0; i < b.rings[0].length; i += 2) {
      w = Math.min(w, b.rings[0][i]); e = Math.max(e, b.rings[0][i]); s = Math.min(s, b.rings[0][i + 1]); n = Math.max(n, b.rings[0][i + 1]);
    }
    const q = document.getElementById('bigmap').getBoundingClientRect(), k = q.width / (Math.max(e - w, n - s) + 80);
    return [q.left + q.width / 2 + (60.92 - (w + e) / 2) * k, q.top + q.height / 2 + (54.55 + (s + n) / 2) * k];
  });
  await foto(movil ? 'mapa-movil' : 'mapa');
  await p.mouse.click(r[0] + 3, r[1]); await p.waitForTimeout(400);
  ok('la chincheta del mapa abre la ficha', await p.$eval('#ficha', (x) => x.open));
  await p.keyboard.press('Escape');
  await p.$eval('#streets', (x) => x.click()); // en el móvil está dentro del menú
  await p.waitForTimeout(200);
  const sitios = await p.$$eval('#list button', (l) => l.map((x) => x.textContent).filter((x) => x.includes('Farmacia')));
  ok('el buscador solo tiene el nombre bueno', sitios.length === 1 && sitios[0].includes('Lanagrán'), sitios);
  await p.$eval('#streets', (x) => x.click()); await p.waitForTimeout(200);
  ok('se encuentra buscando «carapapa»', await p.evaluate(() => [...document.querySelectorAll('#list button')].some((x) => x.textContent.includes('Carapapa'))));
  await p.keyboard.press('Escape');
  if (!movil) {
    await p.evaluate(() => { let i = 0; const g = { id: 'PlayStation', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.gp = g; navigator.getGamepads = () => [{ ...g, timestamp: i++ }]; dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: g })); });
    await p.waitForTimeout(400);
    await p.evaluate(() => { window.gp.buttons[1] = { pressed: true, value: 1 }; }); await p.waitForTimeout(400);
    ok('○ / B abre la ficha', await p.$eval('#ficha', (x) => x.open));
    await p.evaluate(() => { window.gp.buttons[1] = { pressed: false, value: 0 }; }); await p.keyboard.press('Escape');
    const h = await p.evaluate(async () => {
      const m = await import('/src/lib/negocios.ts'), g = m.NEGOCIOS[0].horario;
      return ['2026-12-29T09:00Z', '2026-12-29T13:00Z', '2026-12-29T19:36Z', '2027-01-01T10:00Z', '2027-01-02T13:00Z', '2026-07-06T07:30Z', '2027-01-03T10:00Z']
        .map((x) => m.estado(g, new Date(x)).texto).concat(m.estado(Array(7).fill([['20:00', '02:00']]), new Date('2026-12-29T00:30Z')).texto);
    });
    ['Abierto · cierra a las 13:30', 'Cerrado · abre hoy a las 17:00', 'Cerrado · abre mañana a las 09:00', 'Hoy es festivo: el horario puede variar',
      'Cerrado · abre el lunes a las 09:00', 'Abierto · cierra a las 13:30', 'Cerrado · abre mañana a las 09:00', 'Abierto · cierra a las 02:00']
      .forEach((x, i) => ok(`horario ${i + 1}`, h[i] === x, h[i]));
  }
}
ok('sin errores', !errors.length, errors.join(' | '));
console.log(bad ? `${bad} fallos` : 'todo bien');
await b.close();
process.exit(bad ? 1 : 0);
