import type { NextFunction, Request, Response } from 'express';

/** Error that is turned into a JSON error response with the given HTTP status. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: Record<string, string>,
  ) {
    super(message);
  }
}

export type Links = Record<string, { href: string; method?: string }>;

/** Builds a HATEOAS link object. Method defaults to GET and is omitted then. */
export function link(href: string, method?: string): { href: string; method?: string } {
  return method && method !== 'GET' ? { href, method } : { href };
}

export interface PageParams {
  page: number;
  pageSize: number;
  offset: number;
}

/** Reads and validates `page` and `pageSize` from the query string. */
export function parsePage(query: Request['query'], defaultSize = 10): PageParams {
  const page = query.page === undefined ? 1 : Number(query.page);
  const pageSize = query.pageSize === undefined ? defaultSize : Number(query.pageSize);
  if (!Number.isInteger(page) || page < 1) throw new HttpError(400, 'Invalid query parameter', { page: 'must be an integer >= 1' });
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new HttpError(400, 'Invalid query parameter', { pageSize: 'must be an integer between 1 and 100' });
  }
  return { page, pageSize, offset: (page - 1) * pageSize };
}

/** Wraps a list of items into a paginated HATEOAS envelope. */
export function pageEnvelope<T>(
  basePath: string,
  query: Request['query'],
  params: PageParams,
  totalItems: number,
  items: T[],
) {
  const totalPages = Math.max(1, Math.ceil(totalItems / params.pageSize));
  const pageHref = (page: number) => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (typeof value === 'string' && key !== 'page') qs.set(key, value);
    }
    qs.set('page', String(page));
    qs.set('pageSize', String(params.pageSize));
    return `${basePath}?${qs.toString()}`;
  };
  const links: Links = {
    self: link(pageHref(params.page)),
    first: link(pageHref(1)),
    last: link(pageHref(totalPages)),
  };
  if (params.page > 1) links.prev = link(pageHref(params.page - 1));
  if (params.page < totalPages) links.next = link(pageHref(params.page + 1));
  return { items, page: params.page, pageSize: params.pageSize, totalItems, totalPages, _links: links };
}

/** Parses an optional integer query parameter. */
export function optionalInt(query: Request['query'], name: string): number | undefined {
  const raw = query[name];
  if (raw === undefined || raw === '') return undefined;
  const value = Number(raw);
  if (!Number.isInteger(value)) throw new HttpError(400, 'Invalid query parameter', { [name]: 'must be an integer' });
  return value;
}

/** Parses an optional boolean query parameter ("true"/"false"). */
export function optionalBool(query: Request['query'], name: string): boolean | undefined {
  const raw = query[name];
  if (raw === undefined || raw === '') return undefined;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  throw new HttpError(400, 'Invalid query parameter', { [name]: 'must be true or false' });
}

/** Parses an optional string query parameter restricted to the allowed values. */
export function optionalEnum<T extends string>(query: Request['query'], name: string, allowed: readonly T[]): T | undefined {
  const raw = query[name];
  if (raw === undefined || raw === '') return undefined;
  if (typeof raw !== 'string' || !allowed.includes(raw as T)) {
    throw new HttpError(400, 'Invalid query parameter', { [name]: `must be one of ${allowed.join(', ')}` });
  }
  return raw as T;
}

/** Parses a positive integer route parameter, responding 404 for anything else. */
export function idParam(req: Request, notFoundMessage: string): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, notFoundMessage);
  return id;
}

/** Express error handler that serialises errors in a uniform JSON format. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    if (err.status === 401) res.set('WWW-Authenticate', 'Bearer realm="Algorithmus Visualizer", Basic realm="Algorithmus Visualizer"');
    res.status(err.status).json({ error: { status: err.status, message: err.message, details: err.details } });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: { status: 400, message: 'Malformed JSON body' } });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { status: 500, message: 'Internal server error' } });
}
