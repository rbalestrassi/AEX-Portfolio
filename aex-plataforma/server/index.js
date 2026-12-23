require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express    = require('express');
const session    = require('express-session');
const pgSession  = require('connect-pg-simple')(session);
const path       = require('path');
const pool       = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Proxy trust (Traefik termina HTTPS, Node recebe HTTP) ────────────────────
app.set('trust proxy', 1);

// ── Middlewares ───────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(session({
  store: new pgSession({ pool, tableName: 'session', createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET || 'aex-dev-secret-change-in-prod',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 dias
    httpOnly: true,
    secure: 'auto',
    sameSite: 'lax',
  },
}));

// ── Arquivos estáticos ────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '../public')));

// ── Rotas API ─────────────────────────────────────────────────────────────────
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders',   require('./routes/orders'));
app.use('/api/clients',  require('./routes/clients'));
app.use('/api/admin',    require('./routes/admin'));
app.use('/api/catalogo', require('./routes/catalogo'));
app.use('/api/public',   require('./routes/publico'));

// ── Imagens de produto (servidas localmente) ──────────────────────────────────
app.get('/img/:filename', (req, res) => {
  const filename = req.params.filename;
  if (!/^[\w.-]+-\d+\.png$/i.test(filename)) return res.status(400).end();
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(__dirname, '../public/assets/produtos', filename), (err) => {
    if (err) { res.setHeader('Cache-Control', 'no-store'); res.status(404).end(); }
  });
});

// ── Rota de saúde ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ ok: true, env: process.env.NODE_ENV, ts: new Date().toISOString() });
});

// ── SPA fallback — rotas HTML ─────────────────────────────────────────────────
const pages = {
  '/login':         'login.html',
  '/cadastro':      'cadastro.html',
  '/pedido':        'pedido.html',
  '/meus-pedidos':  'meus-pedidos.html',
  '/admin':         'admin/index.html',
  '/admin/login':   'admin/login.html',
  '/admin/pedidos': 'admin/pedidos.html',
  '/admin/clientes':'admin/clientes.html',
  '/admin/produtos':'admin/produtos.html',
  '/minha-conta':   'minha-conta.html',
};
Object.entries(pages).forEach(([route, file]) => {
  app.get(route, (_, res) =>
    res.sendFile(path.join(__dirname, '../public', file))
  );
});

// Catálogo público (raiz)
app.get('/', (_, res) =>
  res.sendFile(path.join(__dirname, '../public/index.html'))
);

// ── Iniciar ───────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[AEX] Servidor rodando na porta ${PORT} (${process.env.NODE_ENV || 'development'})`);
});

module.exports = app;
