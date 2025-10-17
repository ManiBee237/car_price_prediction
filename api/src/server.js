import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import apiRouter from './routes.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);

// basic settings
app.set('etag', false);

const uploadsDir = path.resolve('uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(compression({ level: 6 }));

app.get('/', (_req, res) => res.json({ ok: true, service: 'car-price-api' }));

app.use('/api', apiRouter);

// 404
app.use((_req, res) => res.status(404).json({ message: 'Could not find this route.' }));

// error handler
app.use((err, _req, res, _next) => {
  console.error('[API ERROR]', err);
  res.status(err?.status || 500).json({ message: err?.message || 'Internal Server Error' });
});

// start
app.listen(PORT, () => {
  console.log(`[env] PORT = ${PORT}`);
  console.log(`[env] PY_API_URL = ${process.env.PY_API_URL || '(missing)'}`);
  console.log(`API listening on :${PORT}`);
});
