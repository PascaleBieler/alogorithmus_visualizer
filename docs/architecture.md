# Architecture

```
Browser (SPA)                                 Node.js server
┌───────────────────────────────┐   HTTP/JSON  ┌────────────────────────────────────────────┐
│ React pages ─ React Router    │ ───────────▶ │ Express 5                                  │
│   │                           │   /api/...   │  ├ security headers                        │
│   ├ algorithms/ (pure TS)     │              │  ├ express.json()                          │
│   ├ benchmark/ ─ sorts.wasm   │              │  ├ authenticate (JWT/Basic)                │
│   ├ api/ (fetch client)       │              │  ├ routes/*                                │
│   ├ localStorage (settings,   │              │  └ errorHandler                            │
│   │   token)                  │              │        │                                   │
│   └ IndexedDB (presets)       │              │   node:sqlite (Algorithmus_Visualizer.db)  │
└───────────────────────────────┘              └────────────────────────────────────────────┘
```

## Frontend

- **Routing**: `src/router.tsx` defines 22 routes inside one `Layout` (sidebar, top bar, footer). Protected routes are wrapped in `RequireAuth`, which redirects to `/login` and returns to the original page after login.
- **Algorithms are pure functions.** Every algorithm in `src/algorithms/` runs once and records its steps as *frames*, e.g. `recordSort('quick-sort', values)` returns snapshots with compared and swapped indices and counters. The UI only plays these frames (`usePlayer` hook), so play, pause, step back and seeking are trivial and the algorithms can be unit-tested without a DOM.
- **Views**: `components/views.tsx` draws bars (`div` heights with CSS transitions), boxes for searching, a CSS grid for pathfinding and SVG for graphs and trees.
- **State**: local component state plus three contexts:
  - `SettingsProvider`: theme, language, speed and motion settings, persisted in `localStorage`. It sets `lang`, `data-theme` and `reduce-motion` on `<html>`.
  - `AuthProvider`: login session (JWT) in `localStorage`. It logs out automatically on expiry or on any `401`.
  - Translation: `useT()` returns `t(key, params)` for the current language. `en.ts` defines all keys, and `de.ts` is typed as `Record<TranslationKey, string>`, so a missing German text is a compile error.
- **API access**: `api/client.ts` wraps `fetch` (JSON, bearer token, uniform `ApiError`). `api/endpoints.ts` has one typed function per endpoint. `useApi` loads data and aborts outdated requests with `AbortController`.
- **Browser storage**:
  - `localStorage`: settings and the session.
  - `IndexedDB` (`storage/presets.ts`): full CRUD for sorting presets with an object store and an index on `algorithm`.
- **WebAssembly**: `benchmark/wasmSorts.ts` loads `/wasm/sorts.wasm`, copies an `Int32Array` into linear memory (growing it if needed), calls the exported sort and copies the result back. `benchmark/jsSorts.ts` contains identical algorithms in JavaScript, so the benchmark compares the engines and not the algorithms.

## Backend

- `app.ts` builds the Express app from a database and a secret (dependency injection by parameter). Tests create it with an in-memory database.
- `db.ts` creates the schema (`users`, `algorithms`, `datasets`, `runs`, with foreign keys and `ON DELETE CASCADE`) and upserts the algorithm catalog from `seed.ts` on every start.
- `auth.ts` handles scrypt password hashing, HS256 JWT signing and verification without external libraries, Basic auth parsing, and the `authenticate(db, secret, required)` middleware.
- `http.ts` contains shared helpers: `HttpError`, query parsing and validation, the pagination envelope with HATEOAS links, and the JSON error handler.
- `routes/` holds one router per resource. Ownership checks return `403`. Private datasets of other users return `404`, so their existence is not revealed.
- In production the same server serves the built SPA (`express.static`) with a fallback to `index.html` for client-side routes.

## Data model

```
users (id, username UNIQUE NOCASE, password_hash, created_at)
algorithms (id PK slug, name, category, time_best, time_average, time_worst, space, stable, in_place, year, description_en, description_de)
datasets (id, owner_id → users, name, description, distribution, values_json, size, is_public, created_at, updated_at)
runs (id, owner_id → users, algorithm_id → algorithms, engine, input_size, duration_ms, note, created_at)
```

## Design decisions

| Decision | Reason |
| --- | --- |
| Pre-recorded frames instead of generators/async sleeps | Free seeking and stepping backwards, deterministic tests |
| Own JWT implementation with `node:crypto` | No extra dependency, and the mechanism stays visible for the paper |
| `node:sqlite` instead of an ORM | Zero native build step on Windows, plain SQL with prepared statements (no SQL injection) |
| Token in header, not cookie | Prevents CSRF (see lecture 10) |
| HATEOAS links drive UI actions | The dataset page shows edit and delete only if the API offers `update` and `delete` |
| Same algorithms in JS and AssemblyScript | Fair engine comparison |
