// Tiny zero-dependency web framework (Express-like subset) so `npm install` has nothing to download.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
export default function createApp() {
  const mw = [], routes = [];
  const app = {
    use(p, f) { if (!f) { f = p; p = '/'; } mw.push({ p, f }); },
    get(p, f) { routes.push({ re: new RegExp('^' + p.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '/?$'), f }); },
    static(dir) {
      const root = path.resolve(dir);
      return (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        let p = decodeURIComponent(req.path); if (p.endsWith('/')) p += 'index.html';
        const file = path.join(root, p);
        if (!file.startsWith(root)) return next();
        fs.readFile(file, (err, buf) => {
          if (err) return next();
          const ext = path.extname(file);
          res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
          res.setHeader('Cache-Control', ext === '.html' ? 'no-cache' : 'public, max-age=3600');
          res.end(buf);
        });
      };
    },
    listen(port, cb) {
      return http.createServer((req, res) => {
        const url = new URL(req.url, 'http://x');
        req.path = url.pathname; req.query = Object.fromEntries(url.searchParams);
        req.ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
        res.status = c => { res.statusCode = c; return res; };
        res.json = o => { res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };
        const fail = () => { if (!res.headersSent) res.status(500).json({ error: 'Server error' }); };
        let i = 0;
        const next = () => {
          while (i < mw.length) {
            const m = mw[i++];
            if (req.path.startsWith(m.p)) { try { return Promise.resolve(m.f(req, res, next)).catch(fail); } catch { return fail(); } }
          }
          const r = req.method === 'GET' && routes.find(r => r.re.test(req.path));
          if (!r) return res.status(404).json({ error: 'Not found' });
          req.params = req.path.match(r.re).groups || {};
          Promise.resolve(r.f(req, res)).catch(fail);
        };
        next();
      }).listen(port, cb);
    },
  };
  return app;
}
