import { Router, type Request } from 'express';
import { authenticate } from '../auth.js';
import type { AppContext } from '../app.js';
import { HttpError, idParam, link, optionalEnum, optionalInt, pageEnvelope, parsePage } from '../http.js';

export const DISTRIBUTIONS = ['random', 'sorted', 'reversed', 'nearly-sorted', 'few-unique', 'custom'] as const;
export const MIN_VALUES = 2;
export const MAX_VALUES = 200;
export const MAX_VALUE = 999;

interface DatasetRow {
  id: number; owner_id: number; owner: string; name: string; description: string; distribution: string;
  values_json: string; size: number; is_public: number; created_at: string; updated_at: string;
}

interface DatasetInput {
  name: string; description: string; distribution: string; values: number[]; isPublic: boolean;
}

/** Validates a dataset request body and returns the normalised input. */
export function validateDataset(body: unknown): DatasetInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  if (name.length < 1 || name.length > 60) errors.name = 'required, at most 60 characters';
  const description = b.description === undefined ? '' : b.description;
  if (typeof description !== 'string' || description.length > 500) errors.description = 'at most 500 characters';
  if (typeof b.distribution !== 'string' || !(DISTRIBUTIONS as readonly string[]).includes(b.distribution)) {
    errors.distribution = `one of ${DISTRIBUTIONS.join(', ')}`;
  }
  const values = b.values;
  if (
    !Array.isArray(values) || values.length < MIN_VALUES || values.length > MAX_VALUES ||
    !values.every((v) => Number.isInteger(v) && v >= 1 && v <= MAX_VALUE)
  ) {
    errors.values = `${MIN_VALUES} to ${MAX_VALUES} integers between 1 and ${MAX_VALUE}`;
  }
  if (typeof b.isPublic !== 'boolean') errors.isPublic = 'must be a boolean';
  if (Object.keys(errors).length) throw new HttpError(422, 'Validation failed', errors);
  return { name, description: description as string, distribution: b.distribution as string, values: values as number[], isPublic: b.isPublic as boolean };
}

function toDataset(row: DatasetRow, viewerId: number | undefined, withValues: boolean) {
  const self = `/api/datasets/${row.id}`;
  const links: Record<string, { href: string; method?: string }> = { self: link(self), collection: link('/api/datasets') };
  if (viewerId === row.owner_id) {
    links.update = link(self, 'PUT');
    links.delete = link(self, 'DELETE');
  }
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    distribution: row.distribution,
    size: row.size,
    isPublic: row.is_public === 1,
    owner: row.owner,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(withValues ? { values: JSON.parse(row.values_json) as number[] } : {}),
    _links: links,
  };
}

const SELECT = 'SELECT d.*, u.username AS owner FROM datasets d JOIN users u ON u.id = d.owner_id';
const SORTS = { newest: 'd.created_at DESC, d.id DESC', name: 'd.name COLLATE NOCASE ASC', size: 'd.size ASC, d.id ASC' } as const;

/** CRUD routes for user-defined input datasets. */
export function datasetRoutes({ db, secret }: AppContext): Router {
  const router = Router();
  const optionalAuth = authenticate(db, secret, false);
  const requireAuth = authenticate(db, secret, true);

  const findVisible = (req: Request): DatasetRow => {
    const id = idParam(req, 'Dataset not found');
    const row = db.prepare(`${SELECT} WHERE d.id = ?`).get(id) as DatasetRow | undefined;
    if (!row || (row.is_public !== 1 && row.owner_id !== req.user?.id)) throw new HttpError(404, 'Dataset not found');
    return row;
  };

  const findOwned = (req: Request): DatasetRow => {
    const row = findVisible(req);
    if (row.owner_id !== req.user!.id) throw new HttpError(403, 'Only the owner may change this dataset');
    return row;
  };

  router.get('/datasets', optionalAuth, (req, res) => {
    const page = parsePage(req.query, 10);
    const distribution = optionalEnum(req.query, 'distribution', DISTRIBUTIONS);
    const minSize = optionalInt(req.query, 'minSize');
    const maxSize = optionalInt(req.query, 'maxSize');
    const owner = optionalEnum(req.query, 'owner', ['me'] as const);
    const sort = optionalEnum(req.query, 'sort', Object.keys(SORTS) as (keyof typeof SORTS)[]) ?? 'newest';
    const q = typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim() : undefined;
    if (owner && !req.user) throw new HttpError(401, 'Authentication required for owner=me');

    const where = ['(d.is_public = 1 OR d.owner_id = ?)'];
    const args: (string | number)[] = [req.user?.id ?? -1];
    if (owner) { where.push('d.owner_id = ?'); args.push(req.user!.id); }
    if (distribution) { where.push('d.distribution = ?'); args.push(distribution); }
    if (minSize !== undefined) { where.push('d.size >= ?'); args.push(minSize); }
    if (maxSize !== undefined) { where.push('d.size <= ?'); args.push(maxSize); }
    if (q) { where.push('(d.name LIKE ? OR d.description LIKE ?)'); args.push(`%${q}%`, `%${q}%`); }
    const clause = `WHERE ${where.join(' AND ')}`;

    const total = (db.prepare(`SELECT COUNT(*) AS n FROM datasets d ${clause}`).get(...args) as { n: number }).n;
    const rows = db
      .prepare(`${SELECT} ${clause} ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`)
      .all(...args, page.pageSize, page.offset) as unknown as DatasetRow[];
    const body = pageEnvelope('/api/datasets', req.query, page, total, rows.map((r) => toDataset(r, req.user?.id, false)));
    res.json({ ...body, _links: { ...body._links, create: link('/api/datasets', 'POST') } });
  });

  router.get('/datasets/:id', optionalAuth, (req, res) => {
    res.json(toDataset(findVisible(req), req.user?.id, true));
  });

  router.post('/datasets', requireAuth, (req, res) => {
    const input = validateDataset(req.body);
    const now = new Date().toISOString();
    const result = db
      .prepare(`INSERT INTO datasets (owner_id, name, description, distribution, values_json, size, is_public, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(req.user!.id, input.name, input.description, input.distribution, JSON.stringify(input.values),
        input.values.length, Number(input.isPublic), now, now);
    const row = db.prepare(`${SELECT} WHERE d.id = ?`).get(result.lastInsertRowid) as unknown as DatasetRow;
    res.status(201).location(`/api/datasets/${row.id}`).json(toDataset(row, req.user!.id, true));
  });

  router.put('/datasets/:id', requireAuth, (req, res) => {
    const existing = findOwned(req);
    const input = validateDataset(req.body);
    db.prepare(`UPDATE datasets SET name = ?, description = ?, distribution = ?, values_json = ?, size = ?, is_public = ?, updated_at = ?
                WHERE id = ?`)
      .run(input.name, input.description, input.distribution, JSON.stringify(input.values), input.values.length,
        Number(input.isPublic), new Date().toISOString(), existing.id);
    const row = db.prepare(`${SELECT} WHERE d.id = ?`).get(existing.id) as unknown as DatasetRow;
    res.json(toDataset(row, req.user!.id, true));
  });

  router.delete('/datasets/:id', requireAuth, (req, res) => {
    const existing = findOwned(req);
    db.prepare('DELETE FROM datasets WHERE id = ?').run(existing.id);
    res.status(204).end();
  });

  return router;
}
