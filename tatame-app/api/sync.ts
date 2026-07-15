import type { VercelRequest, VercelResponse } from '@vercel/node';
import { put, list } from '@vercel/blob';

const AUTH_BLOB = 'tatame-auth.json';
const DATA_BLOB = 'tatame-data.json';

interface AuthData {
  hashedPassword: string;
}

interface AppData {
  profile: object;
  trainings: object[];
  weights: object[];
}

async function readBlob<T>(prefix: string): Promise<T | null> {
  try {
    const { blobs } = await list({ prefix });
    if (blobs.length === 0) return null;
    // no-store + cache-buster: o blob é mutável, sempre lê a versão mais recente
    const res = await fetch(`${blobs[0].url}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json() as T;
  } catch {
    return null;
  }
}

async function writeBlob(path: string, data: unknown): Promise<void> {
  await put(path, JSON.stringify(data), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true, // sobrescreve o mesmo arquivo a cada save (v2+ exige isso)
    contentType: 'application/json',
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  // GET — retorna status (sem token) ou dados completos (com token)
  if (req.method === 'GET') {
    const token = req.query.token as string | undefined;
    const auth = await readBlob<AuthData>('tatame-auth');

    if (!auth) return res.json({ status: 'setup' });
    if (!token) return res.json({ status: 'locked' });
    if (token !== auth.hashedPassword) {
      return res.status(401).json({ error: 'Senha incorreta' });
    }

    const data = await readBlob<AppData>('tatame-data');
    return res.json({ status: 'ok', data });
  }

  // POST — setup (sem auth) ou save (com token)
  if (req.method === 'POST') {
    const token = req.query.token as string | undefined;
    const body = req.body as {
      hashedPassword?: string;
      profile?: object;
      trainings?: object[];
      weights?: object[];
    };

    const auth = await readBlob<AuthData>('tatame-auth');

    // Primeira vez: cria a senha + salva dados iniciais
    if (!auth) {
      if (!body.hashedPassword) {
        return res.status(400).json({ error: 'hashedPassword obrigatório para o setup' });
      }
      await writeBlob(AUTH_BLOB, { hashedPassword: body.hashedPassword });
      if (body.profile || body.trainings) {
        await writeBlob(DATA_BLOB, {
          profile: body.profile ?? {},
          trainings: body.trainings ?? [],
          weights: body.weights ?? [],
        });
      }
      return res.json({ ok: true });
    }

    // Já tem auth — verifica token para salvar dados
    if (!token || token !== auth.hashedPassword) {
      return res.status(401).json({ error: 'Não autorizado' });
    }

    const existing = await readBlob<AppData>('tatame-data');
    const updated: AppData = {
      profile: body.profile ?? existing?.profile ?? {},
      trainings: body.trainings ?? existing?.trainings ?? [],
      weights: body.weights ?? existing?.weights ?? [],
    };
    await writeBlob(DATA_BLOB, updated);
    return res.json({ ok: true });
  }

  return res.status(405).json({ error: 'Método não permitido' });
}
