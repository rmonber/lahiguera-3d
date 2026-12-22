// Guarda las notas de corrección en web/notas/. Solo existe en el servidor de desarrollo.
import { mkdir, writeFile } from 'node:fs/promises';

const MAX = 8 * 1024 * 1024;

export default {
  name: 'notas',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__notas', (req, res) => {
      const reply = (code) => { res.statusCode = code; res.end(); };
      // Exigir JSON obliga al navegador a pedir permiso (CORS) a otras webs.
      if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') return reply(400);
      const chunks = [];
      let size = 0;
      req.on('data', (c) => { size += c.length; size > MAX ? req.destroy() : chunks.push(c); });
      req.on('end', async () => {
        try {
          const { image = '', ...note } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          const name = new Date().toISOString().replace(/[:.]/g, '-'); // el nombre lo pone el servidor
          await mkdir('notas', { recursive: true });
          await writeFile(`notas/${name}.jpg`, Buffer.from(String(image).split(',')[1] ?? '', 'base64'));
          await writeFile(`notas/${name}.json`, JSON.stringify(note, null, 2));
          reply(204);
        } catch (err) {
          console.error('notas:', err);
          reply(500);
        }
      });
    });
  },
};
