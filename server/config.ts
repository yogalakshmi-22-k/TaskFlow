import crypto from 'node:crypto';

const ephemeralSecret = crypto.randomBytes(32).toString('hex');

export function getPort(): number {
  const raw = Number(process.env.PORT || 3000);
  return Number.isFinite(raw) && raw > 0 ? raw : 3000;
}

export function getSupabaseConfig(): { url: string; anonKey: string; enabled: boolean } {
  const url = (process.env.SUPABASE_URL || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
  return {
    url,
    anonKey,
    enabled: Boolean(url && anonKey),
  };
}

export function getSessionSecret(): string {
  const configured = (process.env.SESSION_SECRET || '').trim();
  return configured || ephemeralSecret;
}
