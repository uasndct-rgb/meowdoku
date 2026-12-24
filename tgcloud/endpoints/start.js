import { db } from 'sdk';
import { board, player } from '../lib/game.js';

// время считается с первого открытия поля, повторный вызов его не сбрасывает
export default async function (input, ctx) {
  const { n, seed } = board(input);
  const uid = await player(ctx);
  await db.run(
    'INSERT INTO runs (user_id, n, seed, started) VALUES (:u, :n, :s, :t) ON CONFLICT DO NOTHING',
    { ':u': uid, ':n': n, ':s': seed, ':t': Date.now() });
  return { ok: true };
}
