# Requirement checklist

Mapping of the assessment criteria (combined project, group of two) to the implementation.

## Web programming (SPA)

| Criterion                                     | Where |
|-----------------------------------------------| --- |
| SPA framework using HTML, CSS, JS             | React + TypeScript compiled by Vite, `frontend/` |
| ≥ 9 subpages                                  | 22 routes in `frontend/src/router.tsx`: home, sorting, searching, pathfinding, graphs, trees, compare, benchmark, algorithms, algorithm detail, datasets, dataset detail, new dataset, edit dataset, runs, presets, login, register, account, settings, about, 404 |
| ≥ 6 API interactions                          | 18 different endpoint calls in `frontend/src/api/endpoints.ts` (table below) |
| Standards in HTML/CSS/JS                      | semantic HTML, valid ARIA, no deprecated APIs (`fetch`, not sync XHR), no vendor-only CSS |
| Form with > 3 fields and submit logic         | `DatasetFormPage` (name, description, distribution, size, values, public) with client and server validation, POST/PUT |
| CRUD with IndexedDB / Local- / SessionStorage | IndexedDB presets: create, list, update, delete (`storage/presets.ts`, `PresetsPage`); localStorage settings and session |
| Doc comments on public functions              | JSDoc on all exported functions and components |
| Modern design with animations                 | page transitions, animated bars and grid cells, hover effects, hero animation |
| Responsive, dark/light mode                   | collapsible sidebar below 900 px, system/light/dark theme |
| WebAssembly                                   | `wasm/assembly/index.ts` → `frontend/public/wasm/sorts.wasm`, benchmark page |
| Documentation in Markdown                     | `README.md`, `docs/` |
| Automated tests ≥ 30 % line coverage          | frontend ≈ 69 %, backend ≈ 98 % (`npm run coverage`) |

## API development

| Criterion                                  | Where |
|--------------------------------------------| --- |
| HTTP-based API, ≥ 6 endpoints              | 18 endpoints, see [api.md](api.md) |
| Richardson level ≥ 2 (bonus: level 3)      | resources + HTTP verbs + specific status codes, `_links` in every response |
| Full CRUD                                  | datasets: POST, GET, PUT, DELETE |
| Pagination + filter with ≥ 3 properties    | algorithms (category, stable, inPlace, complexity, q), datasets (distribution, minSize, maxSize, owner, q), runs (algorithm, engine, minSize, maxSize) |
| Authentication with registration           | `POST /api/users`, `POST /api/tokens`, Bearer (JWT) and Basic auth |
| Persistence of all resources in a database | SQLite via `node:sqlite` |
| Doc comments, Markdown docs, tests         | see above |

## Every API endpoint is used by the website

| Endpoint | Used in |
| --- | --- |
| `GET /api` | About page |
| `POST /api/users` | Register page |
| `GET /api/users/me` | Account page |
| `PATCH /api/users/me` | Account page (change password) |
| `DELETE /api/users/me` | Account page (delete account) |
| `POST /api/tokens` | Login page, after registration |
| `GET /api/algorithms` | Algorithms page |
| `GET /api/algorithms/{id}` | Algorithm detail page |
| `GET /api/algorithms/{id}/statistics` | Algorithm detail page |
| `GET /api/datasets` | Datasets page |
| `GET /api/datasets/{id}` | Dataset detail, edit form, sorting page (`?dataset=`) |
| `POST /api/datasets` | New dataset form |
| `PUT /api/datasets/{id}` | Edit dataset form |
| `DELETE /api/datasets/{id}` | Dataset detail page |
| `GET /api/runs` | Runs page |
| `GET /api/runs/{id}` | Runs page (details) |
| `POST /api/runs` | Benchmark page (save) |
| `DELETE /api/runs/{id}` | Runs page |
