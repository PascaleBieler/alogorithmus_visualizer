[![CI](https://github.com/PascaleBieler/alogorithmus_visualizer/actions/workflows/ci.yml/badge.svg)](https://github.com/PascaleBieler/alogorithmus_visualizer/actions/workflows/ci.yml)
# Algorithmus Visualizer

[Deutsche Version](README.de.md)

Algorithmus Visualizer is an algorithm visualization tool. It animates sorting, searching, pathfinding, graph and tree algorithms step by step, compares JavaScript with WebAssembly in a benchmark and lets users share input datasets and benchmark results through a REST API.

The project combines both parts of the module *Webprogrammierung* (HWR Berlin, WiSe 2026):

| Part | Technology |
| --- | --- |
| Single-page application | React 19, TypeScript, React Router 8, Vite 8 |
| Backend / web API | Node.js, Express 5, REST (Richardson level 3, HATEOAS), SQLite (`node:sqlite`) |
| WebAssembly | AssemblyScript sorting algorithms (`wasm/`) |
| Tests | Vitest, Testing Library, Supertest |

## Requirements

- Node.js **22.13 or newer** (uses the built-in `node:sqlite` module)
- npm 10+

## Getting started

```bash
npm install        # installs root, backend and frontend (npm workspaces)
npm run dev        # API on http://localhost:3000, SPA on http://localhost:5173
```

The Vite dev server proxies every `/api` request to the backend, so the SPA and the API share one origin.

### Production build

```bash
npm run build      # builds the SPA into frontend/dist and compiles the backend
JWT_SECRET=change-me npm start   # serves API + SPA on http://localhost:3000
```

The Express server serves `frontend/dist` as static files and falls back to `index.html` for SPA routes.

Alternatively with Docker: `docker compose up --build`.

### Environment variables (backend)

| Variable | Default                                  | Purpose |
| --- |------------------------------------------| --- |
| `PORT` | `3000`                                   | HTTP port |
| `DB_FILE` | `backend/data/Algorithmus_Visualizer.db` | SQLite database file |
| `JWT_SECRET` | random per start                         | Secret used to sign login tokens |

### Tests and coverage

```bash
npm test           # backend + frontend tests
npm run coverage   # line coverage reports (backend ≈ 98 %, frontend ≈ 69 %)
```

### Rebuilding the WebAssembly module

The compiled module is committed as `frontend/public/wasm/sorts.wasm`. To rebuild it from `wasm/assembly/index.ts`:

```bash
cd wasm && npm install && npm run build
```

## CI/CD
GitHub Actions runs on every push and pull request:
- Typecheck, tests with coverage and build for backend and frontend
- Coverage reports available for download under "Artifacts"
- Docker image is built to verify the Dockerfile
- Dependabot suggests minor dependency updates weekly (major updates ignored)
## Project structure

```
Algorithmus_Visualizer/
├─ backend/            Express REST API
│  ├─ src/             app, routes, auth, database, seed data
│  └─ test/            API integration tests (Supertest)
├─ frontend/           React SPA
│  ├─ public/wasm/     compiled WebAssembly module
│  ├─ src/algorithms/  pure algorithm implementations that record animation frames
│  ├─ src/api/         typed API client
│  ├─ src/pages/       one component per route
│  └─ test/            unit and component tests
├─ wasm/               AssemblyScript sources
└─ docs/               architecture, API reference, code style, requirement mapping
```

## Documentation

- [Architecture](docs/architecture.md)
- [REST API reference](docs/api.md)
- [Code style](docs/code-style.md)
- [Requirement checklist](docs/requirements.md)
