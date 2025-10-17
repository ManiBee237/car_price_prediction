import express from 'express';
import multer from 'multer';
import fs from 'node:fs/promises';

const router = express.Router();
const upload = multer({ dest: 'uploads/' });

// helpers
function getPY() {
  const raw = process.env.PY_API_URL;
  return raw ? raw.replace(/\/+$/, '') : null;
}
function requirePy(res) {
  const PY = getPY();
  res.set('x-gw-py', PY || '(missing)');
  if (!PY) {
    res.status(503).json({ error: 'ML service base URL not configured', hint: 'Set PY_API_URL' });
    return null;
  }
  return PY;
}

// health
router.get('/health', (_req, res) => res.json({ ok: true }));
router.get('/health/ml', async (_req, res) => {
  const PY = requirePy(res); if (!PY) return;
  try {
    const r = await fetch(`${PY}/`);
    res.status(r.status).send(await r.text());
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) });
  }
});

// meta
router.get('/meta', async (_req, res) => {
  const PY = requirePy(res); if (!PY) return;
  try {
    const r = await fetch(`${PY}/meta`, { cache: 'no-store' });
    const txt = await r.text();
    let data; try { data = JSON.parse(txt); } catch { data = { raw: txt }; }
    res.set({ 'Cache-Control': 'no-store, no-cache, must-revalidate', 'Pragma': 'no-cache', 'Expires': '0' });
    if (!r.ok) return res.status(502).json({ error: 'Upstream meta error', upstreamStatus: r.status, upstreamBody: data });
    res.status(200).json(data);
  } catch (e) {
    res.status(503).json({ error: 'Meta unavailable', detail: String(e?.message || e) });
  }
});

// train (multipart) — use native FormData/Blob (Undici) when forwarding
router.post('/train', upload.any(), async (req, res) => {
  const PY = requirePy(res); if (!PY) return;
  try {
    const files = Array.isArray(req.files) ? req.files : (req.file ? [req.file] : []);
    const csv = files.find(f => f.fieldname === 'file') || files[0];
    if (!csv) {
      return res.status(400).json({
        error: 'CSV file missing',
        hint: 'Send multipart/form-data with field "file".',
        received: { contentType: req.headers['content-type'], bodyKeys: Object.keys(req.body || {}), files: (files || []).map(f => ({ field: f.fieldname, originalname: f.originalname, mimetype: f.mimetype, size: f.size })) }
      });
    }

    const buf = await fs.readFile(csv.path);
    const blob = new Blob([buf], { type: csv.mimetype || 'text/csv' });
    const form = new FormData();
    form.append('file', blob, csv.originalname || 'data.csv');

    const r = await fetch(`${PY}/train`, { method: 'POST', body: form }); // headers auto-set
    const txt = await r.text();
    let data; try { data = JSON.parse(txt); } catch { data = { raw: txt }; }

    res.status(r.ok ? 200 : 400).json(data);
  } catch (e) {
    console.error('[train] error:', e);
    res.status(500).json({ error: 'Training failed', detail: String(e?.message || e) });
  } finally {
    try {
      if (Array.isArray(req.files)) await Promise.allSettled(req.files.map(f => fs.unlink(f.path)));
      else if (req.file) await fs.unlink(req.file.path);
    } catch {}
  }
});

// predict
router.post('/predict', async (req, res) => {
  const PY = requirePy(res); if (!PY) return;
  try {
    const r = await fetch(`${PY}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });
    const txt = await r.text();
    let data; try { data = JSON.parse(txt); } catch { data = { raw: txt }; }
    res.status(r.ok ? 200 : r.status).json(data);
  } catch (e) {
    res.status(500).json({ error: 'Prediction failed at gateway', detail: String(e?.message || e) });
  }
});

export default router;
