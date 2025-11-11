import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req:NextApiRequest, res:NextApiResponse) {
  res.json({
    campus: process.env.NEXT_PUBLIC_CAMPUS_NAME || '',
    printURL: process.env.PRINT_API_URL ? 'set' : 'missing'
  });
}
