// Laboratorio Virtual de Anatomía — servidor
// Node.js >= 22.5, sin dependencias externas (http + node:sqlite + crypto).
// Uso: npm start  ->  http://localhost:3000   (luego: ngrok http 3000)

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const DATA_DIR = process.env.ANATOMIA_DATA_DIR ? path.resolve(process.env.ANATOMIA_DATA_DIR) : path.join(__dirname, 'data');
mkdirSync(DATA_DIR, { recursive: true });

// ---------- Base de datos ----------
const db = new DatabaseSync(path.join(DATA_DIR, 'anatomia.db'));
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    creado TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS sesiones (
    token TEXT PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    creado TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS resultados (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    modo TEXT NOT NULL,
    sistema TEXT NOT NULL,
    puntaje INTEGER NOT NULL,
    total INTEGER NOT NULL,
    duracion_s INTEGER,
    detalle TEXT,
    fecha TEXT DEFAULT (datetime('now'))
  );
`);

const MAX_REQUEST_BYTES = 100_000;
const loginAttempts = new Map();
const hashPassword = (password, salt) =>
  crypto.scryptSync(password, salt, 64).toString('hex');

// ---------- Utilidades HTTP ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary', '.usdz': 'model/vnd.usdz+zip', '.ico': 'image/x-icon'
};

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = []; let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > MAX_REQUEST_BYTES) throw new Error('Cuerpo demasiado grande');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  try { return raw ? JSON.parse(raw) : {}; } catch { throw new Error('JSON inválido'); }
}

function authUser(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return null;
  return db.prepare(`SELECT u.id, u.usuario, u.nombre FROM sesiones s
                     JOIN usuarios u ON u.id = s.usuario_id WHERE s.token = ? AND s.creado >= datetime('now', '-7 days')`).get(token) || null;
}

function newSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare("DELETE FROM sesiones WHERE creado < datetime('now', '-7 days')").run();
  db.prepare('INSERT INTO sesiones (token, usuario_id) VALUES (?, ?)').run(token, userId);
  return token;
}

// ---------- API ----------
async function api(req, res, url) {
  const route = `${req.method} ${url.pathname}`;

  if (route === 'POST /api/registro') {
    const { usuario, nombre, password } = await readBody(req);
    if (!usuario || !/^[a-zA-Z0-9_.-]{3,30}$/.test(usuario))
      return send(res, 400, { error: 'Usuario: 3–30 caracteres (letras, números, . _ -)' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 128)
      return send(res, 400, { error: 'La contraseña debe tener entre 8 y 128 caracteres' });
    if (db.prepare('SELECT 1 FROM usuarios WHERE usuario = ?').get(usuario))
      return send(res, 409, { error: 'Ese usuario ya existe' });
    if (typeof nombre !== 'undefined' && typeof nombre !== 'string') return send(res, 400, { error: 'Nombre inválido' });
    const salt = crypto.randomBytes(16).toString('hex');
    const info = db.prepare('INSERT INTO usuarios (usuario, nombre, hash, salt) VALUES (?, ?, ?, ?)')
      .run(usuario, (nombre || usuario).slice(0, 60), hashPassword(password, salt), salt);
    const id = Number(info.lastInsertRowid);
    return send(res, 201, { token: newSession(id), usuario: { id, usuario, nombre: nombre || usuario } });
  }

  if (route === 'POST /api/login') {
    const { usuario, password } = await readBody(req);
    const ip = req.socket.remoteAddress || 'local';
    const attempt = loginAttempts.get(ip) || { count: 0, at: Date.now() };
    if (Date.now() - attempt.at > 15 * 60_000) { attempt.count = 0; attempt.at = Date.now(); }
    if (attempt.count >= 10) return send(res, 429, { error: 'Demasiados intentos. Prueba de nuevo en 15 minutos.' });
    const u = db.prepare('SELECT * FROM usuarios WHERE usuario = ?').get(usuario || '');
    const candidate = typeof password === 'string' ? password : '';
    const hashed = u ? hashPassword(candidate, u.salt) : hashPassword(candidate, '00000000000000000000000000000000');
    if (!u || !crypto.timingSafeEqual(Buffer.from(hashed, 'hex'), Buffer.from(u.hash, 'hex'))) {
      attempt.count++; loginAttempts.set(ip, attempt);
      return send(res, 401, { error: 'Usuario o contraseña incorrectos' });
    }
    loginAttempts.delete(ip);
    return send(res, 200, { token: newSession(u.id), usuario: { id: u.id, usuario: u.usuario, nombre: u.nombre } });
  }

  if (route === 'GET /api/ranking') {
    const rows = db.prepare(`
      SELECT u.nombre, COUNT(r.id) AS intentos,
             ROUND(100.0 * SUM(r.puntaje) / SUM(r.total), 1) AS promedio,
             MAX(ROUND(100.0 * r.puntaje / r.total)) AS mejor
      FROM resultados r JOIN usuarios u ON u.id = r.usuario_id
      GROUP BY u.id ORDER BY promedio DESC, intentos DESC LIMIT 10`).all();
    return send(res, 200, rows);
  }

  // --- Rutas protegidas ---
  const user = authUser(req);
  if (!user) return send(res, 401, { error: 'Debes iniciar sesión' });

  if (route === 'GET /api/yo') return send(res, 200, user);

  if (route === 'POST /api/logout') {
    db.prepare('DELETE FROM sesiones WHERE token = ?').run(req.headers.authorization.slice(7));
    return send(res, 200, { ok: true });
  }

  if (route === 'POST /api/resultados') {
    const { modo, sistema, puntaje, total, duracion_s, detalle } = await readBody(req);
    if (!Number.isInteger(puntaje) || !Number.isInteger(total) || total <= 0 || puntaje < 0 || puntaje > total)
      return send(res, 400, { error: 'Puntaje inválido' });
    const info = db.prepare(`INSERT INTO resultados (usuario_id, modo, sistema, puntaje, total, duracion_s, detalle)
                             VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(user.id, String(modo || 'quiz').slice(0, 30), String(sistema || 'todos').slice(0, 30),
           puntaje, total, Number.isFinite(duracion_s) ? Math.round(duracion_s) : null,
           JSON.stringify(detalle ?? []).slice(0, 20000));
    return send(res, 201, { id: Number(info.lastInsertRowid) });
  }

  if (route === 'GET /api/resultados') {
    const rows = db.prepare(`SELECT id, modo, sistema, puntaje, total, duracion_s, fecha
                             FROM resultados WHERE usuario_id = ? ORDER BY id DESC LIMIT 50`).all(user.id);
    return send(res, 200, rows);
  }

  return send(res, 404, { error: 'Ruta no encontrada' });
}

// ---------- Archivos estáticos ----------
async function serveStatic(res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(PUBLIC_DIR, '.' + rel);
  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end(); }
  try {
    const s = await stat(file);
    if (!s.isFile()) throw new Error();
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'strict-origin-when-cross-origin' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('No encontrado');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    return await serveStatic(res, url);
  } catch (err) {
    send(res, 400, { error: err.message || 'Error' });
  }
});

server.listen(PORT, () => {
  console.log(`\n  Laboratorio Virtual de Anatomía`);
  console.log(`  -> http://localhost:${PORT}`);
  console.log(`  Para abrirlo en el celular con HTTPS (necesario para RA):  ngrok http ${PORT}\n`);
});
