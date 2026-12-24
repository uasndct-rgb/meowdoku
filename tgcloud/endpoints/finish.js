import { db } from 'sdk';
import { sql } from 'sdk/db';
import { board, player, score, tooFast, fail, weekStart } from '../lib/game.js';
import { byPoints } from '../lib/top.js';

const int = (v) => (Number.isInteger(v) && v >= 0 ? Math.min(v, 999) : fail('BAD_INPUT'));

export default async function (input, ctx) {
  const { n, seed } = board(input);
  const miss = int(input.miss), hints = int(input.hints);
  const uid = await player(ctx);
  const run = await db.get(sql`SELECT * FROM runs WHERE user_id = ${uid} AND n = ${n} AND seed = ${seed}`);
  if (!run) fail('NO_RUN');
  let { ms, points } = run;
  const fresh = run.finished == null;
  if (fresh) {
    const now = Date.now();
    ms = now - run.started;
    if (tooFast(n, ms)) fail('TOO_FAST');
    points = score(n, ms, miss, hints);
    await db.run(
      'UPDATE runs SET finished = :f, ms = :ms, miss = :m, hints = :h, points = :p WHERE id = :id AND finished IS NULL',
      { ':f': now, ':ms': ms, ':m': miss, ':h': hints, ':p': points, ':id': run.id });
  }
  const { me } = await byPoints(uid, weekStart());
  return { ms, points, fresh, week: me };
}
