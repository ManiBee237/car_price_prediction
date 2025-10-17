import { useCallback, useMemo, useRef, useState } from 'react'
import {
  Upload, FileSpreadsheet, CheckCircle2, XCircle, AlertTriangle, Info, Loader2
} from 'lucide-react'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:4000'
const postTo = (p) => `${API}${p.startsWith('/') ? '' : '/'}${p}`

/** very small CSV peek (no dependency) */
async function peekCSV(file, bytes = 64_000) {
  const slice = file.slice(0, bytes)
  const text = await slice.text()
  const lines = text.replace(/\r\n/g, '\n').split('\n').filter(Boolean)
  const headerLine = lines[0] || ''
  const headers = headerLine.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(h => h.replace(/^"|"$/g, '').trim())
  const sampleRows = lines.slice(1, 6).map(l =>
    l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v => v.replace(/^"|"$/g, '').trim())
  )
  return { headers, sampleRows }
}

/** naive header guessing to reassure users */
function guessMapping(headers) {
  const H = headers.map(h => h.toLowerCase())
  const find = (...keys) => {
    const idx = H.findIndex(h => keys.some(k => h === k || h.includes(k)))
    return idx >= 0 ? headers[idx] : null
  }
  return {
    brand:        find('brand', 'make', 'manufacturer'),
    model:        find('model', 'variant', 'series'),
    fuel:         find('fuel', 'fuel type'),
    transmission: find('transmission', 'gearbox'),
    condition:    find('condition', 'vehicle condition'),
    year:         find('year', 'manufacture year', 'reg year'),
    engine_size:  find('engine_size', 'engine size', 'engine', 'engine_cc', 'engine l'),
    kms_driven:   find('kms_driven', 'kms', 'kilometers', 'mileage', 'odometer'),
    price:        find('price', 'selling_price', 'target', 'sale_price'),
  }
}

export default function Train() {
  const [file, setFile] = useState(null)
  const [peek, setPeek] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [err, setErr] = useState('')
  const inputRef = useRef(null)

  const mapping = useMemo(() => peek?.headers ? guessMapping(peek.headers) : null, [peek])

  const onChoose = async (f) => {
    setErr(''); setResult(null)
    setFile(f || null)
    setPeek(null)
    if (f) {
      try { setPeek(await peekCSV(f)) } catch { /* ignore */ }
    }
  }

  const onDrop = async (e) => {
    e.preventDefault(); setDragOver(false)
    const f = e.dataTransfer.files?.[0]
    if (f) onChoose(f)
  }

  const onStart = async () => {
    if (!file) return
    setLoading(true); setErr(''); setResult(null)
    try {
      const fd = new FormData()
      fd.append('file', file, file.name || 'data.csv') // ✅ field name = "file"

      const res = await fetch(postTo('/api/train'), { method: 'POST', body: fd })
      const txt = await res.text()
      const data = txt ? JSON.parse(txt) : {}
      if (!res.ok) throw new Error(data?.error || data?.detail || 'Training failed')
      setResult(data)
    } catch (e) {
      setErr(e?.message || 'Training failed')
    } finally {
      setLoading(false)
    }
  }

  /** Generate a tiny demo CSV on the fly and upload it */
  const onDemo = async () => {
    const csv = [
      'brand,model,year,engine_size,fuel,transmission,kms_driven,condition,price',
      'Honda,City,2019,1.5,Petrol,Manual,42000,Good,845000',
      'Maruti,Swift,2018,1.2,Petrol,Manual,55000,Good,515000',
      'Hyundai,Creta,2020,1.6,Diesel,Automatic,36000,Excellent,1430000',
      'Toyota,Innova,2017,2.5,Diesel,Manual,88000,Fair,980000',
      'Tata,Nexon,2021,1.5,Diesel,AMT,23000,Excellent,1120000',
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const demoFile = new File([blob], 'demo.csv', { type: 'text/csv' })
    await onChoose(demoFile)
  }

  const clearFile = () => { setFile(null); setPeek(null); setErr(''); setResult(null) }

  const BrandBadge = ({ label, count }) => (
    <div className="surface px-3 py-2 rounded-xl text-sm flex items-center gap-2">
      <CheckCircle2 size={16} className="text-[--color-accent]" /> {label}: <b>{count}</b>
    </div>
  )

  return (
    <div className="card">
      <div className="card-inner space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="h1">Train Model</h2>
          <span className="pill pill-ok hidden sm:inline">Uploads: CSV</span>
        </div>

        {/* Dropzone */}
        <div
          className={`border-2 border-dashed rounded-2xl p-6 bg-white transition cursor-pointer
            ${dragOver ? 'border-[--color-accent] bg-slate-50' : 'border-slate-300'}`}
          onDragOver={(e)=>{e.preventDefault(); setDragOver(true)}}
          onDragLeave={()=>setDragOver(false)}
          onDrop={onDrop}
          onClick={()=>inputRef.current?.click()}
          aria-label="Upload CSV by click or drag and drop"
        >
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-slate-100">
              <Upload />
            </div>
            <div className="flex-1">
              <div className="text-[--color-secondary] font-semibold">Drop your CSV here, or click to choose</div>
              <div className="text-sm text-[--color-muted]">Required columns will be auto-detected. Field name is <code>file</code>.</div>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost" onClick={onDemo}>
                <FileSpreadsheet size={16} /> Use demo data
              </button>
              <input
                type="file"
                ref={inputRef}
                accept=".csv,text/csv"
                className="hidden"
                onChange={e=>onChoose(e.target.files?.[0] || null)}
              />
            </div>
          </div>
          {file && (
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              <span className="surface px-3 py-1.5 rounded-xl">{file.name}</span>
              <span className="text-[--color-muted]">{(file.size/1024).toFixed(1)} KB</span>
              <button type="button" className="text-red-600 inline-flex items-center gap-1" onClick={clearFile}>
                <XCircle size={16}/> Remove
              </button>
            </div>
          )}
        </div>

        {/* Preview */}
        {peek?.headers && (
          <div className="surface p-4">
            <div className="h2 mb-2">Detected headers</div>
            <div className="flex flex-wrap gap-2 mb-3">
              {peek.headers.map((h, i) => (
                <span key={i} className="px-2 py-1 rounded-lg border text-sm bg-white">{h}</span>
              ))}
            </div>

            {mapping && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
                {Object.entries(mapping).map(([k, v]) => (
                  <div key={k} className="surface px-3 py-2 rounded-xl">
                    <span className="text-[--color-muted]">{k}</span>
                    <div className={v ? 'font-medium text-[--color-secondary]' : 'text-red-600'}>
                      {v || 'not found'}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {peek.sampleRows?.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left text-[--color-muted]">
                      {peek.headers.map((h, i) => <th key={i} className="py-2 pr-4">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {peek.sampleRows.map((row, r) => (
                      <tr key={r} className="border-t">
                        {row.map((v, c) => <td key={c} className="py-2 pr-4">{v}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-3 text-xs text-[--color-muted] inline-flex items-center gap-2">
              <Info size={14}/> The server will also infer aliases (e.g. <code>mileage</code> → <code>kms_driven</code>, <code>fuel type</code> → <code>fuel</code>).
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button className="btn btn-primary" onClick={onStart} disabled={!file || loading}>
            {loading ? <><Loader2 className="animate-spin" size={16} /> Training…</> : <>Start Training</>}
          </button>
          {!file && <span className="text-sm text-[--color-muted] inline-flex items-center gap-1"><AlertTriangle size={16}/> Choose a CSV to begin.</span>}
          {err && <span className="text-sm text-red-600">{err}</span>}
        </div>

        {/* Result */}
        {result && (
          <div className="surface p-4">
            <div className="h2 mb-3">Result</div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <BrandBadge label="Rows used" count={result?.train_stats?.rows ?? '—'} />
              <BrandBadge label="Brands" count={result?.meta_counts?.brands ?? 0} />
              <BrandBadge label="Fuel types" count={result?.meta_counts?.fuel_types ?? 0} />
              <BrandBadge label="Transmissions" count={result?.meta_counts?.transmissions ?? 0} />
              <BrandBadge label="Conditions" count={result?.meta_counts?.conditions ?? 0} />
              <BrandBadge label="Brand→Models" count={result?.meta_counts?.models_by_brand ?? 0} />
            </div>

            {Array.isArray(result?.train_stats?.features) && (
              <div className="mt-4">
                <div className="text-sm text-[--color-muted] mb-1">Features used</div>
                <div className="flex flex-wrap gap-2">
                  {result.train_stats.features.map((f) => (
                    <span key={f} className="px-2 py-1 rounded-lg border text-sm bg-white">{f}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 text-sm text-[--color-text]">
              <CheckCircle2 className="inline-block mr-2 text-[--color-accent]" />
              Model trained and saved. You can now switch to <b>Predict</b>.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
