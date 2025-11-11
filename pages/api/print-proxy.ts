import type { NextApiRequest, NextApiResponse } from 'next';

const BASE = process.env.PRINT_API_URL || '';
const TOKEN = process.env.PRINT_API_TOKEN || '';
const TIMEOUT = parseInt(process.env.PRINT_PROXY_TIMEOUT_MS || '15000', 10);

async function doFetch(path:string, init?:RequestInit) {
  const controller = new AbortController();
  const id = setTimeout(()=>controller.abort(), TIMEOUT);
  try {
    const res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { ...(init?.headers||{}), 'X-PRINT-TOKEN': TOKEN },
      signal: controller.signal
    });
    const text = await res.text();
    try { return { ok: res.ok, json: JSON.parse(text) }; }
    catch { return { ok: res.ok, json: { raw: text } }; }
  } finally {
    clearTimeout(id);
  }
}

export default async function handler(req:NextApiRequest, res:NextApiResponse) {
  const a = (req.query.action as string) || 'health';
  if (!BASE) return res.json({ ok:false, error: 'PRINT_API_URL not set' });

  if (a === 'health') {
    const r = await doFetch('/api/health');
    return res.status(r.ok ? 200 : 502).json(r.json);
  }
  if (a === 'catalog') {
    const r = await doFetch('/api/catalog');
    return res.status(r.ok ? 200 : 502).json(r.json);
  }
  if (a === 'print') {
    const r = await doFetch('/api/print', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(req.body) });
    return res.status(r.ok ? 200 : 502).json(r.json);
  }
  if (a === 'print-topic') {
    const r = await doFetch('/api/print-topic', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(req.body) });
    return res.status(r.ok ? 200 : 502).json(r.json);
  }
  res.status(400).json({ ok:false, error:'unknown action' });
}
