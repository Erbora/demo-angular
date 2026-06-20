import express from 'express';
import pg from 'pg';

const { Pool } = pg;

const PORT = Number(process.env.PORT) || 3000;
const DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://postgres:changeme@localhost:5432/appdb';

const pool = new Pool({ connectionString: DATABASE_URL });
let dbReady = false;

// Create the table once the database accepts connections.
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id         SERIAL PRIMARY KEY,
      author     TEXT NOT NULL,
      text       TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  dbReady = true;
}

// The DB container may start after the API; keep retrying in the background.
async function initWithRetry(attempt = 1) {
  try {
    await initDb();
    console.log('Database ready.');
  } catch (err) {
    const delay = Math.min(2000 * attempt, 10000);
    console.warn(`DB not ready (attempt ${attempt}): ${err.message}. Retrying in ${delay}ms...`);
    setTimeout(() => initWithRetry(attempt + 1), delay);
  }
}

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', db: dbReady });
});

app.get('/api/messages', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, author, text, created_at FROM messages ORDER BY created_at DESC LIMIT 100',
    );
    res.json(rows);
  } catch {
    res.status(503).json({ error: 'Database unavailable' });
  }
});

app.post('/api/messages', async (req, res) => {
  const author = String(req.body?.author ?? '').trim().slice(0, 80) || 'Anonymous';
  const text = String(req.body?.text ?? '').trim();
  if (!text) return res.status(400).json({ error: 'text is required' });
  if (text.length > 500) return res.status(400).json({ error: 'text too long (max 500)' });
  try {
    const { rows } = await pool.query(
      'INSERT INTO messages (author, text) VALUES ($1, $2) RETURNING id, author, text, created_at',
      [author, text],
    );
    res.status(201).json(rows[0]);
  } catch {
    res.status(503).json({ error: 'Database unavailable' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API listening on http://0.0.0.0:${PORT}`);
  initWithRetry();
});
