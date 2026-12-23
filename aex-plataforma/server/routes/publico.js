const express = require('express');
const pool    = require('../db');
const router  = express.Router();

const ORIGENS = new Set([
  'https://aexautomotive.com.br',
  'https://www.aexautomotive.com.br',
]);

router.use((req, res, next) => {
  const origem = req.headers.origin;
  if (origem && ORIGENS.has(origem)) {
    res.setHeader('Access-Control-Allow-Origin', origem);
    res.setHeader('Vary', 'Origin');
  }
  next();
});

// GET /api/public/produtos — catálogo do site institucional (sem preços)
router.get('/produtos', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT codigo, part_number, nome, categoria, linhas, veiculos, tipo_oleo, gas,
              tensao, codigo_oem, polia, modelo_compressor, observacoes
       FROM produtos
       WHERE ativo = true
       ORDER BY id ASC`
    );
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(r.rows);
  } catch (err) {
    console.error('[PUBLICO] erro:', err.message);
    res.status(500).json({ error: 'Erro ao carregar produtos.' });
  }
});

module.exports = router;
