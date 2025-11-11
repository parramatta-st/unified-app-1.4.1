import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req:NextApiRequest, res:NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const url = process.env.PRINT_LOG_WEBHOOK_URL;
  if (!url) return res.json({ ok:true, skipped:'no webhook set' });
  try {
    const r = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(req.body||{}) });
    const text = await r.text();
    res.json({ ok: r.ok, status: r.status, result: text });
  } catch (e:any) {
    res.status(500).json({ ok:false, error: e?.message || 'webhook failed' });
  }
}
