module.exports = async function handler(req, res) {
  const upstream = process.env.GOOGLE_SHEETS_API_URL;
  const token = process.env.GOOGLE_SHEETS_API_TOKEN;

  if (!upstream || !token) {
    return res.status(500).json({
      ok: false,
      error: 'Variáveis GOOGLE_SHEETS_API_URL e GOOGLE_SHEETS_API_TOKEN não configuradas na Vercel.'
    });
  }

  try {
    const method = (req.method || 'GET').toUpperCase();
    const target = new URL(upstream);

    if (method === 'GET') {
      const action = req.query && req.query.action ? req.query.action : 'health';
      target.searchParams.set('action', action);
      target.searchParams.set('token', token);
    }

    const init = {
      method,
      headers: { Accept: 'application/json' }
    };

    if (method !== 'GET' && method !== 'HEAD') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(Object.assign({}, body, { token }));
    }

    const upstreamResponse = await fetch(target.toString(), init);
    const text = await upstreamResponse.text();
    let payload;
    try {
      payload = JSON.parse(text);
    } catch (error) {
      payload = { ok: false, error: 'Resposta não JSON recebida do Apps Script.', raw: text.slice(0, 300) };
    }

    return res.status(upstreamResponse.ok ? 200 : upstreamResponse.status).json(payload);
  } catch (error) {
    return res.status(502).json({ ok: false, error: 'Falha ao acessar o Apps Script: ' + error.message });
  }
};
