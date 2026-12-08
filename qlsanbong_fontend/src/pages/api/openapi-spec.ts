import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const backendBase = process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, '') || 'https://qlsbbackend.vercel.app';
  try {
    const backendRes = await fetch(`${backendBase}/OpenAPI.yaml`);
    if (backendRes.ok) {
      const content = await backendRes.text();
      res.setHeader('Content-Type', 'text/yaml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      return res.status(200).send(content);
    }
  } catch {
    // Backend chưa chạy
  }

  return res.status(404).send('# Không tìm thấy tệp OpenAPI.yaml');
}
