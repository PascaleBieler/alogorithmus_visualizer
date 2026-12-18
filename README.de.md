[![CI](https://github.com/PascaleBieler/alogorithmus_visualizer/actions/workflows/ci.yml/badge.svg)](https://github.com/PascaleBieler/alogorithmus_visualizer/actions/workflows/ci.yml)
# Algorithmus Visualizer

[English version](README.md)

Algorithmus Visualizer ist ein Werkzeug zur Visualisierung von Algorithmen. Es animiert Sortier-, Such-, Wegfindungs-, Graph- und Baumalgorithmen Schritt für Schritt und vergleicht in einem Benchmark JavaScript mit WebAssembly. Über eine REST-API können Nutzer Eingabe-Datensätze teilen und ihre Benchmark-Ergebnisse speichern.

Das Projekt verbindet beide Teile des Moduls *Webprogrammierung* (HWR Berlin, WiSe 2026):

| Teil | Technologie |
| --- | --- |
| Single-Page-Application | React 19, TypeScript, React Router 8, Vite 8 |
| Backend / Web-API | Node.js, Express 5, REST (Richardson-Stufe 3, HATEOAS), SQLite (`node:sqlite`) |
| WebAssembly | Sortieralgorithmen in AssemblyScript (`wasm/`) |
| Tests | Vitest, Testing Library, Supertest |

## Voraussetzungen

- Node.js **22.13 oder neuer** (wegen des eingebauten Moduls `node:sqlite`)
- npm 10 oder neuer

## Schnellstart

```bash
npm install        # installiert Root, Backend und Frontend (npm-Workspaces)
npm run dev        # API auf http://localhost:3000, SPA auf http://localhost:5173
```

Der Vite-Entwicklungsserver leitet alle Anfragen an `/api` an das Backend weiter. SPA und API laufen dadurch unter demselben Origin.

### Produktions-Build

```bash
npm run build      # baut die SPA nach frontend/dist und kompiliert das Backend
JWT_SECRET=change-me npm start   # liefert API und SPA auf http://localhost:3000 aus
```

Der Express-Server liefert `frontend/dist` als statische Dateien aus und antwortet bei SPA-Routen mit `index.html`.

Alternativ mit Docker: `docker compose up --build`.

### Umgebungsvariablen (Backend)

| Variable | Standardwert                             | Zweck |
| --- |------------------------------------------| --- |
| `PORT` | `3000`                                   | HTTP-Port |
| `DB_FILE` | `backend/data/Algorithmus_Visualizer.db` | SQLite-Datenbankdatei |
| `JWT_SECRET` | bei jedem Start zufällig                 | Geheimnis zum Signieren der Login-Tokens |

### Tests und Coverage

```bash
npm test           # Tests für Backend und Frontend
npm run coverage   # Berichte zur Line-Coverage (Backend ≈ 98 %, Frontend ≈ 69 %)
```

### WebAssembly-Modul neu bauen

Das kompilierte Modul liegt als `frontend/public/wasm/sorts.wasm` im Repository. So wird es aus `wasm/assembly/index.ts` neu gebaut:

```bash
cd wasm && npm install && npm run build
```

## CI/CD
Bei jedem Push und Pull Request läuft GitHub Actions:
- Typecheck, Tests mit Coverage und Build für Backend und Frontend
- Coverage-Berichte als Download unter "Artifacts"
- Docker-Image wird gebaut (bei Push auf main auch in die GitHub Container Registry)
- Dependabot schlägt wöchentlich kleine Paket-Updates vor (Major-Updates ignoriert)

## Projektstruktur

```
Algorithmus_Visualizer/
├─ backend/            Express-REST-API
│  ├─ src/             App, Routen, Authentifizierung, Datenbank, Seed-Daten
│  └─ test/            API-Integrationstests (Supertest)
├─ frontend/           React-SPA
│  ├─ public/wasm/     kompiliertes WebAssembly-Modul
│  ├─ src/algorithms/  reine Algorithmus-Funktionen, die Animationsschritte aufzeichnen
│  ├─ src/api/         typisierter API-Client
│  ├─ src/pages/       eine Komponente pro Route
│  └─ test/            Unit- und Komponententests
├─ wasm/               AssemblyScript-Quellcode
└─ docs/               Architektur, API-Referenz, Code-Stil, Abgleich mit den Anforderungen
```

## Dokumentation

- [Architektur](docs/architecture.md)
- [REST-API-Referenz](docs/api.md)
- [Code-Stil](docs/code-style.md)
- [Anforderungs-Checkliste](docs/requirements.md)
