/**
 * The picture desk: a page for adding pictures by dropping them in. It exists only while
 * `npm run dev` is running, on this computer. It is never part of the finished site.
 */
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const LIMIT = 40 * 1024 * 1024, FOLDER = { portrait: 'portraits', cover: 'covers', poster: 'posters', photo: 'photos' };

export default function desk() {
  return { name: 'picture-desk', hooks: { 'astro:config:setup': ({ command, config, injectRoute, updateConfig }) => {
    if (command !== 'dev') return; injectRoute({ pattern: '/pictures', entrypoint: './tools/pictures.astro' });
    const at = (p) => fileURLToPath(new URL(`./src/${p}`, config.root)), json = async (f) => JSON.parse(await readFile(at(`data/${f}.json`), 'utf8'));
    const check = async (slot, id) => slot === 'portrait' ? ['hero', 'about'].includes(id) : slot === 'cover' ? (await json('releases')).some((r) => r.id === id) : slot === 'poster' ? (await json('videos')).some((v) => v.id === id) : slot === 'photo' && /^[a-z0-9-]{1,60}$/.test(id);
    const clear = async (dir, id) => { for (const f of await readdir(dir).catch(() => [])) if (f.replace(/\.\w+$/, '') === id && /\.(jpe?g|png|webp|avif)$/i.test(f)) await unlink(`${dir}/${f}`); };
    // saving a file reloads the page, so answer first, and write a whole batch together
    let held = []; const save = (list) => setTimeout(async () => { for (const [dir, id, data] of list) { await mkdir(dir, { recursive: true }); await clear(dir, id); await writeFile(`${dir}/${id}.jpg`, data); } }, 250);
    updateConfig({ vite: { plugins: [{ name: 'picture-desk', configureServer(server) {
      server.middlewares.use('/__pictures', async (req, res) => {
        const say = (code, text) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ message: text })); };
        try {
          // only this page, on this computer, may save pictures
          const host = String(req.headers.host ?? '').replace(/:\d+$/, ''), from = req.headers.origin ? new URL(req.headers.origin).host : ''; if (!['localhost', '127.0.0.1', '[::1]'].includes(host) || from !== req.headers.host) return say(403, 'Open the picture desk on this computer, at localhost.');
          const q = new URL(req.url, 'http://x').searchParams; if (q.has('commit')) { const n = held.length; save(held); held = []; return say(200, `${n} added.`); } const slot = q.get('slot') ?? '', id = q.get('id') ?? ''; if (!(await check(slot, id))) return say(400, 'That slot doesn’t exist.'); const dir = at(`assets/${FOLDER[slot]}`);
          if (req.method === 'DELETE') { say(200, 'Removed'); return void setTimeout(() => clear(dir, id), 250); } if (req.method !== 'POST') return say(405, 'Not available');
          const parts = []; let size = 0; for await (const c of req) { size += c.length; if (size > LIMIT) return say(413, 'That file is over 40 MB. Use a smaller one.'); parts.push(c); }
          let out; try { out = await sharp(Buffer.concat(parts)).rotate().resize({ width: 2600, height: 2600, fit: 'inside', withoutEnlargement: true }).flatten({ background: '#111' }).jpeg({ quality: 90 }).toBuffer({ resolveWithObject: true }); } catch { return say(415, 'That isn’t a picture this can read. Use a JPG, PNG or WebP.'); }
          if (q.has('hold')) held.push([dir, id, out.data]); else save([[dir, id, out.data]]); const small = Math.min(out.info.width, out.info.height) < (slot === 'portrait' ? 1000 : 600); say(200, small ? `Added, but it is small (${out.info.width} x ${out.info.height}) and may look soft` : `Added, ${out.info.width} x ${out.info.height}`);
        } catch (e) { server.config.logger.error(String(e)); say(500, 'That didn’t save. Check the terminal for details.'); }
      });
    } }] } });
  } } };
}
