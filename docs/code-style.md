# Code style

- **Language**: TypeScript everywhere (`strict` mode). All code, comments, commit messages and documentation are written in English. UI texts live only in `frontend/src/i18n/en.ts` and `de.ts`.
- **Formatting**: 2 spaces, single quotes, semicolons, trailing commas, lines up to ~130 characters.
- **Naming**: `camelCase` for variables and functions, `PascalCase` for components, types and classes, `UPPER_CASE` for module constants. Algorithm ids are kebab-case slugs (`quick-sort`) and are shared by the frontend, the backend and the translations.
- **Comments**: every exported (public) function, component and class has a short JSDoc comment (`/** … */`) that says *what* it does. Inline comments are rare and explain *why*, not what.
- **React**: function components and hooks only. One page component per route in `src/pages`. Shared UI goes into `src/components`. No business logic in components: algorithms are pure functions in `src/algorithms`.
- **Imports**: use the `@/` alias for `frontend/src`. Backend imports use explicit `.js` extensions (NodeNext ESM).
- **Accessibility**: semantic HTML first (`header`, `nav`, `main`, `footer`, `label`, `table`, `caption`), ARIA only where HTML has no element for it (`role="status"`, `role="alert"`, `aria-live`, `aria-invalid`). Every input has a label, focus is always visible, and motion can be turned off.
- **API design**: plural nouns, no verbs in URLs, the most specific status code, and `_links` in every response.
- **Tests**: Vitest. Backend tests use Supertest against an in-memory database. Frontend tests cover algorithms, storage, the API client and page rendering.
