// Recorre todas las calles metro a metro: ladeo de la calzada, baches y saltos. Solo en desarrollo.
// Capturas out/ba-*.png. Uso: node baches-test.mjs http://ip:8130 [1/2 | sin-fotos]
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 1000, height: 700 } });
await context.addInitScript(() => localStorage.setItem('lahiguera-ajustes', '{"welcomed":true,"sound":false,"weather":"despejado","hour":1}'));
const page = await context.newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(process.argv[2] ?? 'http://web:4321');
await page.waitForSelector('#loading', { state: 'detached', timeout: 180_000 });
const rows = await page.evaluate(() => {
  const t = window.town, out = [];
  for (const r of t.roads) {
    if (!r.width || r.width < 3) continue;
    const p = [];
    for (let i = 2; i < r.pts.length; i += 2) {
      const ax = r.pts[i - 2], ay = r.pts[i - 1], dx = r.pts[i] - ax, dy = r.pts[i + 1] - ay, L = Math.hypot(dx, dy), m = Math.max(1, Math.round(L));
      for (let k = 0; k < m; k++) p.push([ax + (dx * k) / m, ay + (dy * k) / m, dx / L, dy / L]);
    }
    const h = (q, d = 0) => t.height(q[0] - q[3] * d, q[1] + q[2] * d), z = p.map((q) => h(q)), w = r.width / 2;
    let side = 0, bump = 0, grade = 0, jump = 0, where;
    p.forEach((q, i) => {
      if (Math.max(Math.abs(q[0]), Math.abs(q[1])) > t.half - 15) return;
      const s = Math.abs(h(q, w) - h(q, -w)) / r.width;
      if (s > side) { side = s; where = q.slice(0, 2).map(Math.round); }
      if (z[i + 8] !== undefined && i > 7) bump = Math.max(bump, Math.abs(z[i] - (z[i - 8] + z[i + 8]) / 2));
      if (z[i + 8] !== undefined) grade = Math.max(grade, Math.abs(z[i + 8] - z[i]) / 8);
      if (i) jump = Math.max(jump, Math.abs(z[i] - z[i - 1]));
    });
    out.push({ calle: r.name || '-', m: p.length, side, bump, grade, jump, where });
  }
  return out;
});
const pc = (v) => `${Math.round(v * 100)} %`;
for (const k of ['side', 'bump', 'jump']) {
  console.log(`peores por ${k}`);
  for (const r of [...rows].sort((a, b) => b[k] - a[k]).slice(0, 7))
    console.log(`  ${r.calle} (${r.m} m): ladeo ${pc(r.side)} en ${r.where}, bache ${r.bump.toFixed(2)} m, cuesta ${pc(r.grade)}, salto en 1 m ${r.jump.toFixed(2)}`);
}
console.log(`${rows.length} tramos; ladeo > 8 %: ${rows.filter((r) => r.side > 0.08).length}; bache > 0,3 m: ${rows.filter((r) => r.bump > 0.3).length}`);
const [part, parts] = (process.argv[3] ?? '1/1').split('/').map(Number);
if (parts)
  for (const [i, [name, from, to]] of [['falla', [-150, -124], [-90, -128]], ['cajal', [-205, -92], [-160, -84]], ['cajal2', [-208, -93.5], [-240, -101]],
    ['santaclara', null, 'Calle Santa Clara'], ['sanjuan', null, 'Calle San Juan'], ['huerta', null, 'Calle Huerta Caniles'], ['infante', null, 'Avenida de Blas Infante']].entries()) {
    if (i % parts !== part - 1) continue;
    await page.evaluate(([f, to]) => {
      const t = window.town;
      if (!f) { const p = t.roads.filter((r) => r.name === to).sort((a, b) => b.pts.length - a.pts.length)[0].pts; f = [p[0], p[1]]; to = [p[2], p[3]]; }
      window.walker.goTo(f[0], f[1], Math.atan2(-(to[0] - f[0]), to[1] - f[1]), -0.02);
    }, [from, to]);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `out/ba-${name}.png`, timeout: 120_000 });
  }
await browser.close();
