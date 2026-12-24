import { db } from 'sdk';
import { sql } from 'sdk/db';

// таблица по сумме очков с момента from
export async function byPoints(uid, from) {
  const rows = await db.all(sql`
    SELECT r.user_id AS uid, p.name AS name, SUM(r.points) AS v FROM runs r JOIN players p ON p.id = r.user_id
    WHERE r.finished >= ${from} AND p.hidden = 0 GROUP BY r.user_id ORDER BY v DESC, uid LIMIT 50`);
  const mine = await db.get(sql`SELECT SUM(points) AS v FROM runs WHERE user_id = ${uid} AND finished >= ${from}`);
  const v = mine ? mine.v : null;
  let rank = null;
  if (v != null) {
    const c = await db.get(sql`SELECT COUNT(*) AS c FROM (
      SELECT r.user_id FROM runs r JOIN players p ON p.id = r.user_id
      WHERE r.finished >= ${from} AND p.hidden = 0 AND r.user_id <> ${uid} GROUP BY r.user_id HAVING SUM(r.points) > ${v})`);
    rank = c.c + 1;
  }
  return pack(rows, uid, v, rank);
}

// лучшее время на поле n без ошибок и подсказок
export async function byTime(uid, n) {
  const rows = await db.all(sql`
    SELECT r.user_id AS uid, p.name AS name, MIN(r.ms) AS v FROM runs r JOIN players p ON p.id = r.user_id
    WHERE r.n = ${n} AND r.finished IS NOT NULL AND r.miss = 0 AND r.hints = 0 AND p.hidden = 0
    GROUP BY r.user_id ORDER BY v, uid LIMIT 50`);
  const mine = await db.get(sql`SELECT MIN(ms) AS v FROM runs
    WHERE user_id = ${uid} AND n = ${n} AND finished IS NOT NULL AND miss = 0 AND hints = 0`);
  const v = mine ? mine.v : null;
  let rank = null;
  if (v != null) {
    const c = await db.get(sql`SELECT COUNT(DISTINCT r.user_id) AS c FROM runs r JOIN players p ON p.id = r.user_id
      WHERE r.n = ${n} AND r.finished IS NOT NULL AND r.miss = 0 AND r.hints = 0 AND p.hidden = 0
      AND r.user_id <> ${uid} AND r.ms < ${v}`);
    rank = c.c + 1;
  }
  return pack(rows, uid, v, rank);
}

// Telegram ID наружу не отдаём
function pack(rows, uid, v, rank) {
  let r = 0, prev;
  const out = rows.map((x, i) => {
    if (x.v !== prev) { r = i + 1; prev = x.v; }
    return { rank: r, name: x.name, v: x.v, me: x.uid === uid };
  });
  return { rows: out, me: v == null ? null : { v, rank } };
}
