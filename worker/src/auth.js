import { fail } from './game.js';

// открытый ключ Telegram: подпись проверяется без токена бота
const TG_KEY = 'e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d';
const MAX_AGE = 48 * 3600;

const hex = (s) => Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function telegramUser(initData, env) {
  if (typeof initData !== 'string' || !initData || initData.length > 8192) fail('AUTH');
  const p = new URLSearchParams(initData), sig = p.get('signature');
  if (!sig) fail('AUTH');
  const text = `${env.BOT_ID}:WebAppData\n` + [...p].filter(([k]) => k !== 'hash' && k !== 'signature')
    .map(([k, v]) => `${k}=${v}`).sort().join('\n');
  let ok = false, user;
  try {
    const key = await crypto.subtle.importKey('raw', hex(env.TG_KEY || TG_KEY), { name: 'Ed25519' }, false, ['verify']);
    ok = await crypto.subtle.verify('Ed25519', key, b64(sig), new TextEncoder().encode(text));
    user = JSON.parse(p.get('user'));
  } catch { ok = false; }
  if (!ok || !user || !Number.isSafeInteger(user.id)) fail('AUTH');
  if (Date.now() / 1000 - Number(p.get('auth_date')) > MAX_AGE) fail('AUTH_OLD');
  return user;
}
