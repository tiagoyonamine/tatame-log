import type { VercelRequest, VercelResponse } from '@vercel/node';
import { put, list } from '@vercel/blob';

const DATA_BLOB = 'tatame-data.json';

interface WeightEntry {
  date: string;
  value: number;
}

interface AppData {
  profile: object;
  trainings: object[];
  weights: WeightEntry[];
}

async function readData(): Promise<AppData | null> {
  try {
    const { blobs } = await list({ prefix: 'tatame-data' });
    if (blobs.length === 0) return null;
    const res = await fetch(`${blobs[0].url}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json() as AppData;
  } catch {
    return null;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  // GET — último peso (compatibilidade)
  if (req.method === 'GET') {
    const data = await readData();
    if (!data) return res.status(404).json({ error: 'Sem dados' });
    const latest = [...data.weights].sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!latest) return res.status(404).json({ error: 'Sem peso registrado' });
    return res.json(latest);
  }

  // POST — registra peso vindo do Atalho iOS (auth via WEIGHT_TOKEN)
  if (req.method === 'POST') {
    const token = req.query.token as string;
    if (!token || token !== process.env.WEIGHT_TOKEN) {
      return res.status(401).json({ error: 'Não autorizado' });
    }

    const rawValue = req.query.value as string;
    const value = parseFloat(rawValue?.replace(',', '.'));
    if (isNaN(value) || value < 20 || value > 300) {
      return res.status(400).json({ error: 'Valor inválido' });
    }

    const data = await readData();
    if (!data) {
      return res.status(503).json({ error: 'App ainda não inicializado — abra tatame.sushi.st primeiro' });
    }

    const date = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    const entry: WeightEntry = { date, value };
    const existing = data.weights.findIndex(w => w.date === date);
    const weights =
      existing >= 0
        ? data.weights.map((w, i) => (i === existing ? entry : w))
        : [...data.weights, entry].sort((a, b) => a.date.localeCompare(b.date));

    await put(DATA_BLOB, JSON.stringify({ ...data, weights }), {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });

    return res.json({ ok: true, date, value });
  }

  return res.status(405).json({ error: 'Método não permitido' });
}
