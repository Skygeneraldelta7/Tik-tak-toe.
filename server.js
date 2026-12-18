const http = require('http');
const fs = require('fs');
const path = require('path');
const { Game } = require('./engine.js');

const PORT = process.env.PORT || 3000;
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/engine.js': ['engine.js', 'text/javascript; charset=utf-8'],
};
const rooms = new Map();

const okCode = c => typeof c === 'string' && /^[a-z0-9]{3,20}$/.test(c);
const okToken = t => typeof t === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(t);
const okN = n => Number.isInteger(n) && n >= 1 && n <= 4;

function getRoom(code, n) {
  let r = rooms.get(code);
  if (!r) { r = { n: okN(n) ? n : 3, x: '', o: '', moves: '', clients: new Set(), t: 0 }; rooms.set(code, r); }
  r.t = Date.now();
  return r;
}
function view(r, token) {
  return { n: r.n, x: !!r.x, o: !!r.o, seat: r.x === token ? 'X' : r.o === token ? 'O' : null, moves: r.moves };
}
function push(r) {
  for (const c of r.clients) c.res.write('data: ' + JSON.stringify(view(r, c.token)) + '\n\n');
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}
function body(req) {
  return new Promise(resolve => {
    let s = '';
    req.on('data', d => { s += d; if (s.length > 2000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(s)); } catch (e) { resolve({}); } });
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');

  if (req.method === 'GET' && FILES[url.pathname]) {
    const [file, type] = FILES[url.pathname];
    fs.readFile(path.join(__dirname, file), (err, data) => {
      if (err) { res.writeHead(500); return res.end('Fehler'); }
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
      res.end(data);
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/events') {
    const code = url.searchParams.get('room'), token = url.searchParams.get('token');
    const n = parseInt(url.searchParams.get('n'), 10);
    if (!okCode(code) || !okToken(token)) { res.writeHead(400); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
    const r = getRoom(code, n), client = { res, token };
    r.clients.add(client);
    res.write('retry: 2000\n\ndata: ' + JSON.stringify(view(r, token)) + '\n\n');
    req.on('close', () => r.clients.delete(client));
    return;
  }

  if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
    const b = await body(req);
    if (!okCode(b.room) || !okToken(b.token)) return json(res, 400, { error: 'Ungültige Angaben' });
    const r = getRoom(b.room), t = b.token;

    if (url.pathname === '/api/join') {
      if (r.x !== t && r.o !== t) {
        if (!r.x) r.x = t; else if (!r.o) r.o = t; else return json(res, 409, { error: 'Der Raum ist voll' });
      }
      push(r);
      return json(res, 200, { ok: true });
    }

    if (url.pathname === '/api/move') {
      const seat = r.x === t ? 'X' : r.o === t ? 'O' : null;
      const g = new Game(r.n, r.moves);
      const ci = b.ci;
      if (!seat || !r.x || !r.o || g.res[0][0] || Game.SYM[g.turn] !== seat) return json(res, 400, { error: 'Du bist nicht dran' });
      if (!Number.isInteger(ci) || ci < 0 || ci >= g.cells.length) return json(res, 400, { error: 'Ungültiges Feld' });
      if (g.cells[ci] || !g.allowed().has(Math.floor(ci / 9))) return json(res, 400, { error: 'Dieser Zug ist nicht erlaubt' });
      r.moves += ci.toString(9).padStart(r.n, '0');
      push(r);
      return json(res, 200, { ok: true });
    }

    if (url.pathname === '/api/reset') {
      if (r.x !== t && r.o !== t) return json(res, 400, { error: 'Nur Spieler dürfen neu starten' });
      if (b.n !== undefined) { if (!okN(b.n)) return json(res, 400, { error: 'Ungültige Ebenenzahl' }); r.n = b.n; }
      r.moves = '';
      push(r);
      return json(res, 200, { ok: true });
    }
  }

  res.writeHead(404); res.end('Nicht gefunden');
}).listen(PORT, () => console.log('Läuft auf Port ' + PORT));

setInterval(() => { for (const r of rooms.values()) for (const c of r.clients) c.res.write(': ping\n\n'); }, 25000);
setInterval(() => {
  const old = Date.now() - 6 * 3600 * 1000;
  for (const [k, r] of rooms) if (!r.clients.size && r.t < old) rooms.delete(k);
}, 600000);
