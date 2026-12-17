// Local server: the API plus the static site in ./public. Run with `npm run dev`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));

// Read a .env file if there is one (KEY=value lines), without overriding real environment variables.
if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}
const { app } = await import('./app.js');
const { db } = await import('./db.js');

const server = express();
server.use(app);
server.get(['/admin', '/admin/'], (req, res) => res.sendFile(path.resolve('public/admin/index.html')));
server.get('/order', (req, res) => res.redirect('/#track'));
server.use(express.static('public', { extensions: ['html'] }));

const port = Number(process.env.PORT || 3000);
await db();
server.listen(port, '127.0.0.1', () => console.log(`Xavier Imports running on http://localhost:${port}  (admin: /admin/)`));
