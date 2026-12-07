// Servidor do portfólio: entrega o site, a API pública e o painel administrativo.
import express from 'express';
import { readFile, writeFile, rename, mkdir, unlink } from 'node:fs/promises';
import { randomBytes, timingSafeEqual, createHash, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.join(__dirname, 'content');
const UPLOADS = path.join(__dirname, 'public', 'uploads');
const FILES = {
  site: path.join(CONTENT, 'site.json'),
  projects: path.join(CONTENT, 'projects.json'),
  messages: path.join(CONTENT, 'messages.json'),
  auth: path.join(CONTENT, 'auth.json'), // senha trocada pelo painel (só o hash)
};
const PORT = process.env.PORT || 3000;
const PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_HOURS = 8;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '22mb' }));

/* ---------- arquivos de dados ---------- */
const load = async (key, fallback) => {
  try { return JSON.parse(await readFile(FILES[key], 'utf8')); } catch { return fallback; }
};
const save = async (key, data) => {
  await mkdir(CONTENT, { recursive: true });
  const tmp = FILES[key] + '.tmp';
  await writeFile(tmp, JSON.stringify(data, null, 2));
  await rename(tmp, FILES[key]);
};

/* ---------- validação ---------- */
const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);
const url = (v) => {
  const s = str(v, 500);
  return /^(https?:\/\/|mailto:|tel:|\/uploads\/|#|$)/i.test(s) ? s : '';
};
const color = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : '#2b4de2');
const list = (v, fn, max = 30) => (Array.isArray(v) ? v.slice(0, max).map(fn) : []);
const lines = (v, len, max) => list(typeof v === 'string' ? v.split(/\r?\n/) : v, (x) => str(x, len), max).filter(Boolean);
const KINDS = ['land', 'shop', 'dash', 'rest', 'folio'];
const ICONS = ['site', 'landing', 'shop', 'system', 'mobile', 'design', 'seo', 'support'];

const cleanProject = (p, id) => ({
  id,
  n: str(p.n, 80) || 'Sem nome',
  c: str(p.c, 40) || 'Outros',
  k: KINDS.includes(p.k) ? p.k : 'land',
  col: color(p.col),
  d: str(p.d, 600),
  t: list(typeof p.t === 'string' ? p.t.split(',') : p.t, (x) => str(x, 30), 12).filter(Boolean),
  live: url(p.live),
  code: url(p.code),
  img: /^\/uploads\/[\w.-]+$/.test(p.img || '') ? p.img : '',
  pdf: /^\/uploads\/[\w.-]+\.pdf$/.test(p.pdf || '') ? p.pdf : '',
  featured: !!p.featured,
  about: str(p.about, 4000),
  done: lines(p.done, 200, 30),
  stack: lines(p.stack, 160, 30),
});

const cleanSite = (s) => ({
  name: str(s.name, 60),
  role: str(s.role, 80),
  hero: {
    title: str(s.hero?.title, 140),
    text: str(s.hero?.text, 600),
    facts: list(s.hero?.facts, (x) => str(x, 50), 6).filter(Boolean),
  },
  projectsIntro: str(s.projectsIntro, 400),
  services: list(s.services, (x) => ({ h: str(x.h, 60), p: str(x.p, 300), b: str(x.b, 50), i: ICONS.includes(x.i) ? x.i : 'site' }), 8),
  steps: list(s.steps, (x) => ({ h: str(x.h, 60), p: str(x.p, 300) }), 6),
  tools: list(s.tools, (x) => ({ n: str(x.n, 40), k: str(x.k, 20) }), 40).filter((x) => x.n),
  contact: {
    title: str(s.contact?.title, 120),
    text: str(s.contact?.text, 400),
    channels: list(s.contact?.channels, (x) => ({ label: str(x.label, 30), value: str(x.value, 120), url: url(x.url) }), 10).filter((x) => x.label),
  },
  sampleNote: !!s.sampleNote,
});

/* ---------- sessão do painel ---------- */
const sessions = new Map(); // token -> expira em
const attempts = new Map(); // ip -> [tentativas]
const tooMany = (map, ip, max, ms) => {
  const now = Date.now();
  const recent = (map.get(ip) || []).filter((t) => now - t < ms);
  recent.push(now);
  map.set(ip, recent);
  return recent.length > max;
};
const cookie = (req, name) => {
  const m = (req.headers.cookie || '').match(new RegExp('(?:^|; )' + name + '=([^;]+)'));
  return m ? m[1] : '';
};
const hash = (s) => createHash('sha256').update(s).digest();
const scryptAsync = promisify(scrypt);
const derive = async (senha, salt) => scryptAsync(senha, Buffer.from(salt, 'hex'), 64);

// Se a senha foi trocada pelo painel, vale a do content/auth.json; senão, a ADMIN_PASSWORD do .env.
const checkPassword = async (senha) => {
  const saved = await load('auth', null);
  if (saved?.salt && saved?.hash) {
    const got = await derive(senha, saved.salt);
    return timingSafeEqual(got, Buffer.from(saved.hash, 'hex'));
  }
  if (!PASSWORD) return null;
  return timingSafeEqual(hash(senha), hash(PASSWORD));
};
const auth = (req, res, next) => {
  const t = cookie(req, 'sid');
  const exp = sessions.get(t);
  if (!exp || exp < Date.now()) { sessions.delete(t); return res.status(401).json({ erro: 'Faça login.' }); }
  next();
};

app.post('/api/login', async (req, res) => {
  if (tooMany(attempts, req.ip, 8, 15 * 60 * 1000)) return res.status(429).json({ erro: 'Muitas tentativas. Aguarde 15 minutos.' });
  const ok = await checkPassword(str(req.body.senha, 200));
  if (ok === null) return res.status(503).json({ erro: 'Defina ADMIN_PASSWORD no arquivo .env e reinicie o servidor.' });
  if (!ok) return res.status(401).json({ erro: 'Senha incorreta.' });
  const token = randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + SESSION_HOURS * 3600 * 1000);
  const secure = req.secure ? '; Secure' : '';
  res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_HOURS * 3600}${secure}`);
  res.json({ ok: true });
});
app.post('/api/logout', (req, res) => {
  sessions.delete(cookie(req, 'sid'));
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  res.json({ ok: true });
});
app.get('/api/me', auth, (req, res) => res.json({ ok: true }));

/* ---------- painel: trocar a senha ---------- */
app.put('/api/admin/password', auth, async (req, res) => {
  if (tooMany(attempts, req.ip, 8, 15 * 60 * 1000)) return res.status(429).json({ erro: 'Muitas tentativas. Aguarde 15 minutos.' });
  const atual = str(req.body?.atual, 200);
  const nova = String(req.body?.nova ?? '');
  if (!(await checkPassword(atual))) return res.status(400).json({ erro: 'A senha atual está errada.', campo: 'atual' });
  if (nova.length < 8) return res.status(400).json({ erro: 'A nova senha precisa ter pelo menos 8 caracteres.', campo: 'nova' });
  if (nova.length > 200) return res.status(400).json({ erro: 'A nova senha pode ter no máximo 200 caracteres.', campo: 'nova' });
  if (nova === atual) return res.status(400).json({ erro: 'A nova senha precisa ser diferente da atual.', campo: 'nova' });
  const salt = randomBytes(16).toString('hex');
  const h = (await derive(nova, salt)).toString('hex');
  await save('auth', { salt, hash: h, trocadaEm: new Date().toISOString() });
  // encerra as outras sessões abertas; mantém só a de quem trocou
  const mine = cookie(req, 'sid');
  for (const t of sessions.keys()) if (t !== mine) sessions.delete(t);
  res.json({ ok: true });
});

/* ---------- dados públicos (a home lê daqui) ---------- */
app.get('/data/site.json', async (req, res) => res.set('Cache-Control', 'no-cache').json(await load('site', {})));
app.get('/data/projects.json', async (req, res) => res.set('Cache-Control', 'no-cache').json(await load('projects', [])));

/* ---------- painel: página inicial ---------- */
app.put('/api/admin/site', auth, async (req, res) => {
  const site = cleanSite(req.body || {});
  await save('site', site);
  res.json(site);
});

/* ---------- painel: projetos ---------- */
app.post('/api/admin/projects', auth, async (req, res) => {
  const all = await load('projects', []);
  const p = cleanProject(req.body || {}, 'p' + randomBytes(5).toString('hex'));
  all.unshift(p);
  await save('projects', all);
  res.status(201).json(p);
});
app.put('/api/admin/projects/:id', auth, async (req, res) => {
  const all = await load('projects', []);
  const i = all.findIndex((p) => p.id === req.params.id);
  if (i < 0) return res.status(404).json({ erro: 'Projeto não encontrado.' });
  all[i] = cleanProject(req.body || {}, all[i].id);
  await save('projects', all);
  res.json(all[i]);
});
app.delete('/api/admin/projects/:id', auth, async (req, res) => {
  const all = await load('projects', []);
  const gone = all.find((p) => p.id === req.params.id);
  await save('projects', all.filter((p) => p.id !== req.params.id));
  for (const f of [gone?.img, gone?.pdf]) if (f) unlink(path.join(UPLOADS, path.basename(f))).catch(() => {});
  res.json({ ok: true });
});
app.put('/api/admin/projects-order', auth, async (req, res) => {
  const all = await load('projects', []);
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const sorted = [...all].sort((a, b) => {
    const ia = ids.indexOf(a.id), ib = ids.indexOf(b.id);
    return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
  });
  await save('projects', sorted);
  res.json(sorted);
});

/* ---------- painel: imagens ---------- */
app.post('/api/admin/upload', auth, async (req, res) => {
  const m = String(req.body?.data || '').match(/^data:image\/(png|jpeg|webp);base64,(.+)$/);
  if (!m) return res.status(400).json({ erro: 'Envie uma imagem PNG, JPG ou WebP.' });
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 4 * 1024 * 1024) return res.status(413).json({ erro: 'Imagem acima de 4 MB.' });
  await mkdir(UPLOADS, { recursive: true });
  const name = randomBytes(8).toString('hex') + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
  await writeFile(path.join(UPLOADS, name), buf);
  res.status(201).json({ url: '/uploads/' + name });
});

/* ---------- painel: PDF do projeto ---------- */
app.post('/api/admin/upload-pdf', auth, async (req, res) => {
  const m = String(req.body?.data || '').match(/^data:application\/pdf;base64,(.+)$/);
  if (!m) return res.status(400).json({ erro: 'Envie um arquivo PDF.' });
  const buf = Buffer.from(m[1], 'base64');
  if (buf.subarray(0, 5).toString() !== '%PDF-') return res.status(400).json({ erro: 'O arquivo não é um PDF válido.' });
  if (buf.length > 15 * 1024 * 1024) return res.status(413).json({ erro: 'PDF acima de 15 MB.' });
  await mkdir(UPLOADS, { recursive: true });
  const base = str(req.body?.nome, 60).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'projeto';
  const name = base + '-' + randomBytes(4).toString('hex') + '.pdf';
  await writeFile(path.join(UPLOADS, name), buf);
  res.status(201).json({ url: '/uploads/' + name });
});

/* ---------- contato ---------- */
const hits = new Map();
app.post('/api/contact', async (req, res) => {
  if (tooMany(hits, req.ip, 5, 10 * 60 * 1000)) return res.status(429).json({ erro: 'Muitas mensagens. Tente mais tarde.' });
  const msg = {
    id: randomBytes(6).toString('hex'),
    nome: str(req.body.nome, 100),
    contato: str(req.body.contato, 150),
    tipo: str(req.body.tipo, 60),
    descricao: str(req.body.descricao, 3000),
    recebidaEm: new Date().toISOString(),
    lida: false,
  };
  if (!msg.nome || !msg.contato || !msg.descricao) return res.status(400).json({ erro: 'Preencha nome, contato e descrição.' });
  const all = await load('messages', []);
  all.unshift(msg);
  await save('messages', all);
  console.log(`Nova mensagem de ${msg.nome} (${msg.tipo})`);
  res.status(201).json({ ok: true });
});
app.get('/api/admin/messages', auth, async (req, res) => res.json(await load('messages', [])));
app.put('/api/admin/messages/:id', auth, async (req, res) => {
  const all = await load('messages', []);
  const m = all.find((x) => x.id === req.params.id);
  if (m) m.lida = !!req.body?.lida;
  await save('messages', all);
  res.json({ ok: true });
});
app.delete('/api/admin/messages/:id', auth, async (req, res) => {
  const all = await load('messages', []);
  await save('messages', all.filter((x) => x.id !== req.params.id));
  res.json({ ok: true });
});

/* ---------- páginas ---------- */
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.use('/uploads', express.static(UPLOADS, { maxAge: '7d', immutable: true }));
// HTML, CSS e JS sempre conferidos com o servidor, para mudanças aparecerem na hora
app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0, index: 'index.html' }));

// HOST=127.0.0.1 no .env do servidor: só o Caddy (HTTPS) fala com o app
app.listen(PORT, process.env.HOST || undefined, () => {
  console.log(`Portfólio rodando em http://localhost:${PORT}`);
  console.log(`Painel em http://localhost:${PORT}/admin`);
  if (!PASSWORD) console.warn('Atenção: ADMIN_PASSWORD não definida. O login do painel fica bloqueado até você definir no .env');
});
