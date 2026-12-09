/* =========================================================
   MEDLAB Diagnósticos — Servidor Node.js + API de Agentes
   Serve o PWA estático + API REST dos 4 agentes autônomos
   Uso: node server.js (porta padrão 8080)
   ========================================================= */
const http = require('http');
const fs = require('fs');
const path = require('path');
const agents = require('./backend/agents');

const PORT = process.env.PORT || 8080;
const HOST = '127.0.0.1';
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'same-origin'
};

function json(res, status, data) {
  res.writeHead(status, { ...SEC_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function authorized(req) {
  return req.headers['x-medlab-client'] === 'medlab-pwa-v1';
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { resolve({}); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const p = url.pathname;

  // ---------------- Rotas da API de Agentes ----------------
  if (p.startsWith('/api/') && req.method === 'POST' && !authorized(req)) {
    return json(res, 403, { error: 'Cabeçalho de autenticação ausente' });
  }

  if (p === '/api/agents' && req.method === 'GET') {
    return json(res, 200, agents.getSummary());
  }

  const runMatch = p.match(/^\/api\/agents\/([a-z-]+)\/run$/);
  if (runMatch && req.method === 'POST') {
    const ag = agents.runAgent(runMatch[1]);
    if (!ag) return json(res, 404, { error: 'Agente não encontrado' });
    return json(res, 200, { ok: true, agent: ag, summary: agents.getSummary() });
  }

  if (p === '/api/guias' && req.method === 'POST') {
    const body = await readBody(req);
    const guia = agents.addGuia(body);
    return json(res, 201, { ok: true, guia, summary: agents.getSummary() });
  }

  if (p === '/api/agendamentos' && req.method === 'POST') {
    const body = await readBody(req);
    const agendamento = agents.addAgendamento(body);
    return json(res, 201, { ok: true, agendamento, summary: agents.getSummary() });
  }

  if (p === '/api/email/sync' && req.method === 'POST') {
    const body = await readBody(req);
    const email = agents.syncEmail(body);
    return json(res, 201, { ok: true, email, summary: agents.getSummary() });
  }

  if (p === '/api/email/status' && req.method === 'GET') {
    const s = agents.getSummary();
    return json(res, 200, { ok: true, emailDestino: s.emailDestino, total: s.stats.emailsSincronizados });
  }

  const cancelMatch = p.match(/^\/api\/agendamentos\/([^/]+)\/cancelar$/);
  if (cancelMatch && req.method === 'POST') {
    const agendamento = agents.cancelAgendamento(cancelMatch[1]);
    return json(res, 200, { ok: true, agendamento, summary: agents.getSummary() });
  }

  // ---------------- Arquivos Estáticos do PWA ----------------
  let rel = decodeURIComponent(p === '/' ? '/index.html' : p);
  const fullPath = path.normalize(path.join(ROOT, rel));
  if (!fullPath.startsWith(ROOT) || fullPath.includes(`${path.sep}backend${path.sep}`) || path.basename(fullPath) === 'server.js') {
    res.writeHead(403); return res.end('Forbidden');
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404); return res.end('Not found');
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { ...SEC_HEADERS, 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(fullPath).pipe(res);
  });
});

// Loop autônomo dos agentes a cada 15 segundos
setInterval(() => agents.runCycle(), 15000);

server.listen(PORT, HOST, () => {
  console.log(`MEDLAB Server + Agentes Back-end rodando em http://${HOST}:${PORT}`);
});
