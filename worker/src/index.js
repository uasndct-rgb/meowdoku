import { telegramUser } from './auth.js';
import { GameError, fail, board, score, tooFast, cleanName, weekStart } from './game.js';
import { byPoints, byTime } from './top.js';

const count = (v) => (Number.isInteger(v) && v >= 0 ? Math.min(v, 999) : fail('BAD_INPUT'));

const routes = {
  // время считается с первого открытия поля, повторный вызов его не сбрасывает
  async start(db, uid, input) {
    const { n, seed } = board(input);
    await db.prepare('INSERT INTO runs (user_id, n, seed, started) VALUES (?1, ?2, ?3, ?4) ON CONFLICT DO NOTHING')
      .bind(uid, n, seed, Date.now()).run();
    return { ok: true };
  },
  async finish(db, uid, input) {
    const { n, seed } = board(input), miss = count(input.miss), hints = count(input.hints);
    const run = await db.prepare('SELECT * FROM runs WHERE user_id = ?1 AND n = ?2 AND seed = ?3').bind(uid, n, seed).first();
    if (!run) fail('NO_RUN');
    let { ms, points } = run;
    const fresh = run.finished == null;
    if (fresh) {
      const now = Date.now();
      ms = now - run.started;
      if (tooFast(n, ms)) fail('TOO_FAST');
      points = score(n, ms, miss, hints);
      await db.prepare('UPDATE runs SET finished = ?1, ms = ?2, miss = ?3, hints = ?4, points = ?5 WHERE id = ?6 AND finished IS NULL')
        .bind(now, ms, miss, hints, points, run.id).run();
    }
    return { ms, points, fresh, week: (await byPoints(db, uid, weekStart())).me };
  },
  // { tab: 'week' | 'all' | 'time', n?, hidden? }
  async top(db, uid, input) {
    if (typeof input.hidden === 'boolean')
      await db.prepare('UPDATE players SET hidden = ?1 WHERE id = ?2').bind(input.hidden ? 1 : 0, uid).run();
    let res;
    if (input.tab === 'time') {
      if (!Number.isInteger(input.n) || input.n < 6 || input.n > 10) fail('BAD_INPUT');
      res = await byTime(db, uid, input.n);
    } else res = await byPoints(db, uid, input.tab === 'all' ? 0 : weekStart());
    return { ...res, hidden: !!(await db.prepare('SELECT hidden FROM players WHERE id = ?1').bind(uid).first('hidden')) };
  },
};

export default {
  async fetch(req, env) {
    const headers = {
      'Access-Control-Allow-Origin': env.ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store', Vary: 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const reply = (status, body) => Response.json(body, { status, headers });
    const name = new URL(req.url).pathname.slice(1);
    if (req.method !== 'POST' || !Object.hasOwn(routes, name)) return reply(404, { error: 'NOT_FOUND' });
    try {
      const raw = await req.text();
      if (raw.length > 16384) fail('BAD_INPUT');
      let body; try { body = JSON.parse(raw); } catch { fail('BAD_INPUT'); }
      const user = await telegramUser(body?.initData, env);
      const input = body.input && typeof body.input === 'object' ? body.input : {};
      await env.DB.prepare('INSERT INTO players (id, name) VALUES (?1, ?2) ON CONFLICT (id) DO UPDATE SET name = excluded.name WHERE name <> excluded.name')
        .bind(user.id, cleanName(user.first_name)).run();
      return reply(200, await routes[name](env.DB, user.id, input));
    } catch (e) {
      if (e instanceof GameError) return reply(e.message.startsWith('AUTH') ? 401 : 400, { error: e.message });
      console.error(e);
      return reply(500, { error: 'INTERNAL' });
    }
  },
};
