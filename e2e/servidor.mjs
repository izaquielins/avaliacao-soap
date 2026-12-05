// Servidor estático do build para os testes de tela, com a mesma CSP do netlify.toml.
// Uso: node e2e/servidor.mjs [porta]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(raiz, 'dist/soapp/browser');
const csp = /Content-Security-Policy = "([^"]+)"/.exec(fs.readFileSync(path.join(raiz, 'netlify.toml'), 'utf8'))[1];
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.ico': 'image/x-icon' };
const porta = Number(process.argv[2] || 4300);

http.createServer((req, res) => {
  let f = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html'); // SPA
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream', 'Content-Security-Policy': csp, 'Cache-Control': 'no-cache' });
  fs.createReadStream(f).pipe(res);
}).listen(porta, () => console.log('servindo ' + DIST + ' em http://localhost:' + porta));
