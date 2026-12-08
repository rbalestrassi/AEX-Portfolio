const express = require('express');
const crypto  = require('crypto');
const pool    = require('../db');
const router  = express.Router();

const BASE_URL = process.env.BASE_URL || 'https://pedidos.aexautomotive.com.br';

function autenticar(req, res, next) {
  const chave    = req.headers['x-api-key'] || '';
  const esperada = process.env.CATALOGO_API_KEY || '';
  if (!esperada) return res.status(401).json({ error: 'API key inválida ou ausente.' });
  const h1 = crypto.createHash('sha256').update(chave).digest();
  const h2 = crypto.createHash('sha256').update(esperada).digest();
  if (!crypto.timingSafeEqual(h1, h2)) {
    return res.status(401).json({ error: 'API key inválida ou ausente.' });
  }
  next();
}

// GET /api/catalogo — retorna produtos ativos com campos públicos
router.get('/', autenticar, async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT codigo, nome, descricao, foto
       FROM produtos
       WHERE ativo = true
       ORDER BY id ASC`
    );

    const produtos = r.rows.map(p => ({
      codigo:    p.codigo,
      nome:      p.nome,
      descricao: p.descricao || '',
      foto:      p.foto ? `${BASE_URL}/img/${p.foto}` : null,
    }));

    res.json({ total: produtos.length, produtos });
  } catch (err) {
    console.error('[CATALOGO] erro:', err.message);
    res.status(500).json({ error: 'Erro ao carregar catálogo.' });
  }
});

module.exports = router;
