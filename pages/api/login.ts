import type { NextApiRequest, NextApiResponse } from 'next';
import { serialize } from 'cookie';

export default function handler(req:NextApiRequest, res:NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const { password, tutor, campus } = req.body || {};
  if (!password || password !== process.env.TUTOR_PASSWORD) {
    return res.status(401).json({ ok:false, error:'Invalid password' });
  }
  const value = JSON.stringify({ tutor, campus, t: Date.now() });
  res.setHeader('Set-Cookie', serialize('st_session', value, {
    path: '/', httpOnly: false, sameSite: 'lax', maxAge: 60*60*24*30
  }));
  res.json({ ok:true });
}
