// таблица по сумме очков с момента from
export async function byPoints(db, uid, from) {
  const rows = await db.prepare(`
    SELECT r.user_id AS uid, p.name AS name, SUM(r.points) AS v FROM runs r JOIN players p ON p.id = r.user_id
    WHERE r.finished >= ?1 AND p.hidden = 0 GROUP BY r.user_id ORDER BY v DESC, uid LIMIT 50`).bind(from).all();
  const v = await db.prepare('SELECT SUM(points) AS v FROM runs WHERE user_id = ?1 AND finished >= ?2').bind(uid, from).first('v');
  let rank = null;
  if (v != null) rank = 1 + await db.prepare(`SELECT COUNT(*) AS c FROM (
      SELECT r.user_id FROM runs r JOIN players p ON p.id = r.user_id
      WHERE r.finished >= ?1 AND p.hidden = 0 AND r.user_id <> ?2 GROUP BY r.user_id HAVING SUM(r.points) > ?3)`)
    .bind(from, uid, v).first('c');
  return pack(rows.results, uid, v, rank);
}

// лучшее время на поле n без ошибок и подсказок
export async function byTime(db, uid, n) {
  const clean = 'r.n = ?1 AND r.finished IS NOT NULL AND r.miss = 0 AND r.hints = 0';
  const rows = await db.prepare(`
    SELECT r.user_id AS uid, p.name AS name, MIN(r.ms) AS v FROM runs r JOIN players p ON p.id = r.user_id
    WHERE ${clean} AND p.hidden = 0 GROUP BY r.user_id ORDER BY v, uid LIMIT 50`).bind(n).all();
  const v = await db.prepare(`SELECT MIN(r.ms) AS v FROM runs r WHERE ${clean} AND r.user_id = ?2`).bind(n, uid).first('v');
  let rank = null;
  if (v != null) rank = 1 + await db.prepare(`SELECT COUNT(DISTINCT r.user_id) AS c FROM runs r JOIN players p ON p.id = r.user_id
      WHERE ${clean} AND p.hidden = 0 AND r.user_id <> ?2 AND r.ms < ?3`).bind(n, uid, v).first('c');
  return pack(rows.results, uid, v, rank);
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
