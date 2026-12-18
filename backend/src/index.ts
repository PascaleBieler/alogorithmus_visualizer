import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDatabase } from './db.js';

const port = Number(process.env.PORT ?? 3000);
const dbFile = process.env.DB_FILE ?? fileURLToPath(new URL('../data/Algorithmus_Visualizer.db', import.meta.url));
const staticDir = fileURLToPath(new URL('../../frontend/dist', import.meta.url));

let secret = process.env.JWT_SECRET;
if (!secret) {
  secret = randomBytes(32).toString('hex');
  console.warn('JWT_SECRET is not set - using a random secret. Tokens become invalid after a restart.');
}

const app = createApp({ db: openDatabase(dbFile), secret, staticDir });
app.listen(port, () => {
  console.log(`Algorithmus Visualizer API running on http://localhost:${port}/api`);
});
