import { table, integer, text, index, uniqueIndex } from 'sdk/db';

export const players = table('players', {
  id: integer('id').primaryKey(), // Telegram ID
  name: text('name').notNull(),
  hidden: integer('hidden').notNull().default(0),
});

// одна строка на игрока и поле: повторное прохождение того же поля не засчитывается
export const runs = table('runs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  n: integer('n').notNull(),
  seed: integer('seed').notNull(),
  started: integer('started').notNull(), // мс, время сервера
  finished: integer('finished'),
  ms: integer('ms'),
  miss: integer('miss'),
  hints: integer('hints'),
  points: integer('points'),
}, (t) => ({
  uq: uniqueIndex('uq_runs_board').on(t.userId, t.n, t.seed),
  byTime: index('idx_runs_finished').on(t.finished),
  bySize: index('idx_runs_size').on(t.n, t.ms),
}));
