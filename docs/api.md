# REST API reference

Base URL: `/api`. All bodies are JSON. The API reaches **level 3 of the Richardson Maturity Model**: resources have their own URLs (level 1), the HTTP method defines the operation (level 2) and every response contains `_links` that tell the client what it can do next (level 3, HATEOAS). A client only needs to know `GET /api`.

## Authentication

1. Register with `POST /api/users`.
2. Get a token with `POST /api/tokens` (JSON body or `Authorization: Basic …`).
3. Send `Authorization: Bearer <token>` with protected requests.

Protected endpoints also accept HTTP **Basic** authentication. Tokens are HS256-signed JSON Web Tokens (claims `iss`, `sub`, `name`, `iat`, `exp`) and are valid for two hours. Passwords are stored as salted `scrypt` hashes. A missing or invalid login returns `401` with a `WWW-Authenticate` header.

## Endpoints

| # | Method | Path | Auth | Description | Success |
| --- | --- | --- | --- | --- | --- |
| 1 | GET | `/api` | – | Entry point with links to all resources | 200 |
| 2 | POST | `/api/users` | – | Register (`username`, `password`) | 201 + `Location` |
| 3 | GET | `/api/users/me` | ✔ | Own profile with counts | 200 |
| 4 | PATCH | `/api/users/me` | ✔ | Change password (`currentPassword`, `newPassword`) | 204 |
| 5 | DELETE | `/api/users/me` | ✔ | Delete account and all own data | 204 |
| 6 | POST | `/api/tokens` | – | Log in, returns a bearer token | 201 |
| 7 | GET | `/api/algorithms` | – | Catalog, paginated and filterable | 200 |
| 8 | GET | `/api/algorithms/{id}` | – | One algorithm | 200 |
| 9 | GET | `/api/algorithms/{id}/statistics` | – | Benchmark statistics of all users | 200 |
| 10 | GET | `/api/datasets` | optional | Public datasets (+ own private ones), paginated and filterable | 200 |
| 11 | GET | `/api/datasets/{id}` | optional | One dataset including its values | 200 |
| 12 | POST | `/api/datasets` | ✔ | Create a dataset | 201 + `Location` |
| 13 | PUT | `/api/datasets/{id}` | ✔ owner | Replace a dataset | 200 |
| 14 | DELETE | `/api/datasets/{id}` | ✔ owner | Delete a dataset | 204 |
| 15 | GET | `/api/runs` | ✔ | Own benchmark runs, paginated and filterable | 200 |
| 16 | GET | `/api/runs/{id}` | ✔ owner | One run | 200 |
| 17 | POST | `/api/runs` | ✔ | Save a benchmark run | 201 + `Location` |
| 18 | DELETE | `/api/runs/{id}` | ✔ owner | Delete a run | 204 |

Every endpoint is used by the SPA (see [requirements.md](requirements.md)).

## Pagination

Collections accept `page` (≥ 1) and `pageSize` (1–100) and answer with:

```json
{
  "items": [],
  "page": 2,
  "pageSize": 10,
  "totalItems": 42,
  "totalPages": 5,
  "_links": {
    "self":  { "href": "/api/datasets?page=2&pageSize=10" },
    "first": { "href": "/api/datasets?page=1&pageSize=10" },
    "prev":  { "href": "/api/datasets?page=1&pageSize=10" },
    "next":  { "href": "/api/datasets?page=3&pageSize=10" },
    "last":  { "href": "/api/datasets?page=5&pageSize=10" },
    "create": { "href": "/api/datasets", "method": "POST" }
  }
}
```

Filter parameters are kept in all page links.

## Filters

| Collection | Parameters |
| --- | --- |
| `/api/algorithms` | `category` (sorting, searching, pathfinding, graph, tree), `stable` (true/false), `inPlace` (true/false), `complexity` (average time, e.g. `O(n log n)`), `q` (text), `sort` (category, name, year) |
| `/api/datasets` | `distribution` (random, sorted, reversed, nearly-sorted, few-unique, custom), `minSize`, `maxSize`, `owner=me`, `q`, `sort` (newest, name, size) |
| `/api/runs` | `algorithm`, `engine` (js, wasm), `minSize`, `maxSize`, `sort` (newest, fastest, size) |

Invalid filter values return `400`.

## Resources

### Dataset (request body for POST and PUT)

```json
{
  "name": "Reverse staircase",
  "description": "Worst case for insertion sort",
  "distribution": "reversed",
  "values": [9, 8, 7, 6, 5, 4, 3, 2, 1],
  "isPublic": true
}
```

Rules: `name` 1–60 characters, `description` ≤ 500, `values` 2–200 integers between 1 and 999. The response adds `id`, `size`, `owner`, `createdAt`, `updatedAt` and `_links`. The links `update` (PUT) and `delete` (DELETE) are only included for the owner, and the SPA shows the edit and delete buttons based on them.

### Run (request body for POST)

```json
{ "algorithmId": "quick-sort", "engine": "wasm", "inputSize": 100000, "durationMs": 8.6, "note": "median of 3" }
```

`algorithmId` must be a sorting algorithm of the catalog.

## Errors

```json
{ "error": { "status": 422, "message": "Validation failed", "details": { "name": "required, at most 60 characters" } } }
```

| Status | Meaning |
| --- | --- |
| 400 | Malformed JSON or invalid query parameter |
| 401 | Not logged in, wrong credentials or expired token |
| 403 | Logged in, but not the owner / wrong current password |
| 404 | Resource does not exist (also for private datasets of other users) |
| 409 | Username already taken |
| 422 | Body failed validation (`details` names the fields) |

## Security headers

Every response sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` and a Content Security Policy (`script-src 'self' 'wasm-unsafe-eval'`, `object-src 'none'`, `frame-ancestors 'none'`). Tokens are sent in a header instead of cookies, which prevents CSRF.
