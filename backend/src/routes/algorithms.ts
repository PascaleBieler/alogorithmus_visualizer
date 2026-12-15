import { Router } from 'express';
import type { AppContext } from '../app.js';
import { HttpError, link, optionalBool, optionalEnum, pageEnvelope, parsePage } from '../http.js';
import { CATEGORIES } from '../seed.js';

interface AlgorithmRow {
  id: string; name: string; category: string; time_best: string; time_average: string; time_worst: string;
  space: string; stable: number | null; in_place: number | null; year: number | null;
  description_en: string; description_de: string;
}

const toBool = (v: number | null) => (v === null ? null : v === 1);

/** Converts a database row into the public algorithm representation. */
export function toAlgorithm(row: AlgorithmRow) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    complexity: { best: row.time_best, average: row.time_average, worst: row.time_worst, space: row.space },
    stable: toBool(row.stable),
    inPlace: toBool(row.in_place),
    year: row.year,
    description: { en: row.description_en, de: row.description_de },
    _links: {
      self: link(`/api/algorithms/${row.id}`),
      statistics: link(`/api/algorithms/${row.id}/statistics`),
      collection: link('/api/algorithms'),
    },
  };
}

const SORTS = { name: 'name ASC', year: 'year IS NULL, year ASC', category: "CASE category WHEN 'sorting' THEN 0 WHEN 'searching' THEN 1 WHEN 'pathfinding' THEN 2 WHEN 'graph' THEN 3 ELSE 4 END, name ASC" } as const;

/** Read-only routes for the algorithm catalog including filtering and statistics. */
export function algorithmRoutes({ db }: AppContext): Router {
  const router = Router();

  router.get('/algorithms', (req, res) => {
    const page = parsePage(req.query, 10);
    const category = optionalEnum(req.query, 'category', CATEGORIES);
    const stable = optionalBool(req.query, 'stable');
    const inPlace = optionalBool(req.query, 'inPlace');
    const complexity = typeof req.query.complexity === 'string' && req.query.complexity ? req.query.complexity : undefined;
    const q = typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim() : undefined;
    const sort = optionalEnum(req.query, 'sort', Object.keys(SORTS) as (keyof typeof SORTS)[]) ?? 'category';

    const where: string[] = [];
    const args: (string | number)[] = [];
    if (category) { where.push('category = ?'); args.push(category); }
    if (stable !== undefined) { where.push('stable = ?'); args.push(Number(stable)); }
    if (inPlace !== undefined) { where.push('in_place = ?'); args.push(Number(inPlace)); }
    if (complexity) { where.push('time_average = ?'); args.push(complexity); }
    if (q) { where.push('(name LIKE ? OR description_en LIKE ? OR description_de LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const total = (db.prepare(`SELECT COUNT(*) AS n FROM algorithms ${clause}`).get(...args) as { n: number }).n;
    const rows = db
      .prepare(`SELECT * FROM algorithms ${clause} ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`)
      .all(...args, page.pageSize, page.offset) as unknown as AlgorithmRow[];
    res.json(pageEnvelope('/api/algorithms', req.query, page, total, rows.map(toAlgorithm)));
  });

  router.get('/algorithms/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM algorithms WHERE id = ?').get(req.params.id) as AlgorithmRow | undefined;
    if (!row) throw new HttpError(404, 'Algorithm not found');
    res.json(toAlgorithm(row));
  });

  router.get('/algorithms/:id/statistics', (req, res) => {
    const exists = db.prepare('SELECT 1 FROM algorithms WHERE id = ?').get(req.params.id);
    if (!exists) throw new HttpError(404, 'Algorithm not found');
    const byEngine = db
      .prepare(`SELECT engine, COUNT(*) AS runs, AVG(duration_ms) AS avgDurationMs, MIN(duration_ms) AS minDurationMs,
                AVG(input_size) AS avgInputSize, MAX(input_size) AS maxInputSize
                FROM runs WHERE algorithm_id = ? GROUP BY engine ORDER BY engine`)
      .all(req.params.id);
    const recent = db
      .prepare(`SELECT r.engine, r.input_size AS inputSize, r.duration_ms AS durationMs, r.created_at AS createdAt, u.username
                FROM runs r JOIN users u ON u.id = r.owner_id WHERE r.algorithm_id = ? ORDER BY r.created_at DESC, r.id DESC LIMIT 5`)
      .all(req.params.id);
    const totalRuns = byEngine.reduce((sum, e) => sum + Number((e as { runs: number }).runs), 0);
    res.json({
      algorithmId: req.params.id,
      totalRuns,
      byEngine,
      recentRuns: recent,
      _links: { self: link(`/api/algorithms/${req.params.id}/statistics`), algorithm: link(`/api/algorithms/${req.params.id}`) },
    });
  });

  return router;
}
