import { Router, type Request } from 'express';
import { authenticate } from '../auth.js';
import type { AppContext } from '../app.js';
import { HttpError, idParam, link, optionalEnum, optionalInt, pageEnvelope, parsePage } from '../http.js';

export const ENGINES = ['js', 'wasm'] as const;

interface RunRow {
  id: number; owner_id: number; algorithm_id: string; algorithm_name: string; engine: string;
  input_size: number; duration_ms: number; note: string; created_at: string;
}

function toRun(row: RunRow) {
  const self = `/api/runs/${row.id}`;
  return {
    id: row.id,
    algorithmId: row.algorithm_id,
    algorithmName: row.algorithm_name,
    engine: row.engine,
    inputSize: row.input_size,
    durationMs: row.duration_ms,
    note: row.note,
    createdAt: row.created_at,
    _links: {
      self: link(self),
      delete: link(self, 'DELETE'),
      algorithm: link(`/api/algorithms/${row.algorithm_id}`),
      collection: link('/api/runs'),
    },
  };
}

const SELECT = 'SELECT r.*, a.name AS algorithm_name FROM runs r JOIN algorithms a ON a.id = r.algorithm_id';
const SORTS = { newest: 'r.created_at DESC, r.id DESC', fastest: 'r.duration_ms ASC', size: 'r.input_size DESC' } as const;

/** Routes for benchmark runs. All runs are private to their owner. */
export function runRoutes({ db, secret }: AppContext): Router {
  const router = Router();
  router.use('/runs', authenticate(db, secret, true));

  const findOwned = (req: Request): RunRow => {
    const id = idParam(req, 'Run not found');
    const row = db.prepare(`${SELECT} WHERE r.id = ?`).get(id) as RunRow | undefined;
    if (!row) throw new HttpError(404, 'Run not found');
    if (row.owner_id !== req.user!.id) throw new HttpError(403, 'This run belongs to another user');
    return row;
  };

  router.get('/runs', (req, res) => {
    const page = parsePage(req.query, 10);
    const engine = optionalEnum(req.query, 'engine', ENGINES);
    const minSize = optionalInt(req.query, 'minSize');
    const maxSize = optionalInt(req.query, 'maxSize');
    const sort = optionalEnum(req.query, 'sort', Object.keys(SORTS) as (keyof typeof SORTS)[]) ?? 'newest';
    const algorithm = typeof req.query.algorithm === 'string' && req.query.algorithm ? req.query.algorithm : undefined;

    const where = ['r.owner_id = ?'];
    const args: (string | number)[] = [req.user!.id];
    if (algorithm) { where.push('r.algorithm_id = ?'); args.push(algorithm); }
    if (engine) { where.push('r.engine = ?'); args.push(engine); }
    if (minSize !== undefined) { where.push('r.input_size >= ?'); args.push(minSize); }
    if (maxSize !== undefined) { where.push('r.input_size <= ?'); args.push(maxSize); }
    const clause = `WHERE ${where.join(' AND ')}`;

    const total = (db.prepare(`SELECT COUNT(*) AS n FROM runs r ${clause}`).get(...args) as { n: number }).n;
    const rows = db
      .prepare(`${SELECT} ${clause} ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`)
      .all(...args, page.pageSize, page.offset) as unknown as RunRow[];
    const body = pageEnvelope('/api/runs', req.query, page, total, rows.map(toRun));
    res.json({ ...body, _links: { ...body._links, create: link('/api/runs', 'POST') } });
  });

  router.get('/runs/:id', (req, res) => {
    res.json(toRun(findOwned(req)));
  });

  router.post('/runs', (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const errors: Record<string, string> = {};
    const algorithm = typeof b.algorithmId === 'string'
      ? db.prepare("SELECT id FROM algorithms WHERE id = ? AND category = 'sorting'").get(b.algorithmId)
      : undefined;
    if (!algorithm) errors.algorithmId = 'must be the id of a sorting algorithm';
    if (typeof b.engine !== 'string' || !(ENGINES as readonly string[]).includes(b.engine)) errors.engine = 'js or wasm';
    if (!Number.isInteger(b.inputSize) || (b.inputSize as number) < 1 || (b.inputSize as number) > 10_000_000) {
      errors.inputSize = 'integer between 1 and 10000000';
    }
    if (typeof b.durationMs !== 'number' || !Number.isFinite(b.durationMs) || b.durationMs < 0) errors.durationMs = 'number >= 0';
    const note = b.note === undefined ? '' : b.note;
    if (typeof note !== 'string' || note.length > 200) errors.note = 'at most 200 characters';
    if (Object.keys(errors).length) throw new HttpError(422, 'Validation failed', errors);

    const result = db
      .prepare('INSERT INTO runs (owner_id, algorithm_id, engine, input_size, duration_ms, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(req.user!.id, b.algorithmId as string, b.engine as string, b.inputSize as number, b.durationMs as number, note as string,
        new Date().toISOString());
    const row = db.prepare(`${SELECT} WHERE r.id = ?`).get(result.lastInsertRowid) as unknown as RunRow;
    res.status(201).location(`/api/runs/${row.id}`).json(toRun(row));
  });

  router.delete('/runs/:id', (req, res) => {
    const row = findOwned(req);
    db.prepare('DELETE FROM runs WHERE id = ?').run(row.id);
    res.status(204).end();
  });

  return router;
}
