import type { NextApiRequest, NextApiResponse } from 'next';
import nodemailer from 'nodemailer';

export default async function handler(req:NextApiRequest, res:NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const { to, subject, html } = req.body || {};
  if (!to) return res.status(400).json({ ok:false, error:'Missing "to"' });

  try {
    const t = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
    });

    const info = await t.sendMail({
      from: process.env.MAIL_USER,
      to,
      replyTo: process.env.REPLY_TO || process.env.MAIL_USER,
      subject: subject || 'Lesson Feedback',
      html: html || 'Hello'
    });

    res.json({ ok:true, id: info.messageId });
  } catch (e:any) {
    res.status(500).json({ ok:false, error: e?.message || 'send failed' });
  }
}
