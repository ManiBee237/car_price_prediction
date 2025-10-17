import { useEffect, useMemo, useState } from 'react'
import { Car, Fuel, Gauge, Settings2, Calendar, RefreshCw, CheckCircle2 } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:4000'
const api = (p) => `${API_BASE}${p.startsWith('/') ? '' : '/'}${p}`

const FALLBACK = {
  brands: ['Maruti','Hyundai','Tata','Honda','Toyota','Mahindra','Kia','Renault','Skoda','Volkswagen'],
  models_by_brand: {
    Maruti: ['Swift','Baleno','Dzire','Wagon R','Alto'],
    Hyundai: ['i10','i20','Grand i10','Venue','Creta','Verna'],
    Tata: ['Tiago','Tigor','Altroz','Nexon','Harrier'],
    Honda: ['City','Amaze','Jazz','WR-V'],
    Toyota: ['Glanza','Etios','Innova','Fortuner','Yaris'],
    Mahindra: ['Bolero','Scorpio','XUV300','XUV700','Thar'],
    Kia: ['Seltos','Sonet','Carens'],
    Renault: ['Kwid','Triber','Kiger'],
    Skoda: ['Rapid','Slavia','Kushaq'],
    Volkswagen: ['Polo','Vento','Taigun']
  },
  fuel_types: ['Petrol','Diesel','CNG','Hybrid','Electric'],
  transmissions: ['Manual','Automatic','AMT','CVT','DCT'],
  conditions: ['Excellent','Good','Fair','Needs Work'],
  ranges: { year:[2005,2025], engine_size:[0.8,3.0], mileage:[0,300000] }
}

const INR = (n) => `₹ ${Math.round(n).toLocaleString('en-IN')}`

/** Segmented control with CLEAR active state */
function Seg({ value, setValue, options, ariaLabel }) {
  return (
    <div className="seg flex flex-wrap gap-2" role="tablist" aria-label={ariaLabel}>
      {options.map(opt => {
        const active = value === opt
        return (
          <button
            key={opt}
            type="button"
            onClick={() => setValue(opt)}
            role="tab"
            aria-selected={active}
            data-active={active ? 'true' : 'false'}
            className="pill"
            /* hard fallback so it's ALWAYS visible */
            style={active ? {
              backgroundColor: 'var(--color-primary)',
              color: '#fff',
              borderColor: 'var(--color-primary)'
            } : undefined}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}


export default function PredictForm({ onPredicted }) {
  const [meta, setMeta] = useState(null)
  const M = meta || FALLBACK

  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const [price, setPrice] = useState(null)

  const [form, setForm] = useState(() => {
    const b = FALLBACK.brands[0]
    const m = FALLBACK.models_by_brand[b][0]
    return {
      brand: b,
      model: m,
      year: Math.min(2018, FALLBACK.ranges.year[1]),
      engine_size: FALLBACK.ranges.engine_size[0],
      fuel_type: FALLBACK.fuel_types[0],
      transmission: FALLBACK.transmissions[0],
      mileage: 30000,
      condition: FALLBACK.conditions[0]
    }
  })
  const update = (k, v) => setForm(s => ({ ...s, [k]: v }))

  // optional meta enhancement
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const r = await fetch(api(`/api/meta?t=${Date.now()}`), { cache: 'no-store' })
        if (!r.ok) return
        const m = await r.json()
        if (!m?.brands?.length || cancelled) return
        setMeta(m)
        const brand = m.brands[0]
        const models = (m.models_by_brand?.[brand] || [])
        const yearMin = m.ranges?.year?.[0] ?? FALLBACK.ranges.year[0]
        const yearMax = m.ranges?.year?.[1] ?? FALLBACK.ranges.year[1]
        const engMin  = m.ranges?.engine_size?.[0] ?? FALLBACK.ranges.engine_size[0]
        const kmMin   = m.ranges?.mileage?.[0] ?? FALLBACK.ranges.mileage[0]
        setForm(s => ({
          ...s,
          brand,
          model: models[0] || s.model,
          fuel_type: (m.fuel_types?.[0]) || s.fuel_type,
          transmission: (m.transmissions?.[0]) || s.transmission,
          condition: (m.conditions?.[0]) || s.condition,
          year: Math.min(Math.max(s.year, yearMin), yearMax),
          engine_size: Math.max(s.engine_size, engMin),
          mileage: Math.max(s.mileage, kmMin)
        }))
      } catch {}
    })()
    return () => { cancelled = true }
  }, [])

  const modelsForBrand = useMemo(
    () => (M.models_by_brand[form.brand] || []),
    [M, form.brand]
  )

  const onBrandChange = (b) => {
    const models = M.models_by_brand[b] || []
    setForm(s => ({ ...s, brand: b, model: models[0] || '' }))
  }

  const presets = [
    { label: 'City 1.5L 2019',  data: { brand: 'Honda',  model: 'City',  fuel_type: 'Petrol', transmission: 'Manual',    year: 2019, engine_size: 1.5, mileage: 42000, condition: 'Good' }},
    { label: 'Swift 1.2L 2018', data: { brand: 'Maruti', model: 'Swift', fuel_type: 'Petrol', transmission: 'Manual',    year: 2018, engine_size: 1.2, mileage: 55000, condition: 'Good' }},
    { label: 'Creta 1.6L 2020', data: { brand: 'Hyundai',model: 'Creta', fuel_type: 'Diesel', transmission: 'Automatic', year: 2020, engine_size: 1.6, mileage: 36000, condition: 'Excellent' }},
  ]
  const applyPreset = (p) => {
    const models = M.models_by_brand[p.brand] || []
    setForm(s => ({
      ...s,
      ...p,
      brand: p.brand,
      model: models.includes(p.model) ? p.model : (models[0] || '')
    }))
  }

  const buildPredictPayload = () => ({
    brand: String(form.brand || ''),
    model: String(form.model || ''),
    fuel: String(form.fuel_type || ''),
    transmission: String(form.transmission || ''),
    condition: String(form.condition || ''),
    year: Number(form.year || 0),
    engine_size: Number(form.engine_size || 0),
    kms: Number(form.mileage || 0)
  })

  const onSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setErr(''); setPrice(null)
    try {
      const payload = buildPredictPayload()
      const res = await fetch(api('/api/predict'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const txt = await res.text()
      const data = txt ? JSON.parse(txt) : {}
      if (!res.ok) throw new Error(data?.error || data?.detail || 'Predict failed')

      const p = typeof data.price === 'number'
        ? data.price
        : (typeof data.predicted_price === 'number' ? data.predicted_price : null)
      if (p === null) throw new Error('Invalid response (price missing).')

      setPrice(p)
      onPredicted?.({ ...payload, price: p, ts: Date.now() })
    } catch (e) {
      setErr(e?.message || 'Prediction failed.')
    } finally {
      setLoading(false)
    }
  }

  const yMin = M.ranges.year[0], yMax = M.ranges.year[1]
  const eMin = M.ranges.engine_size[0], eMax = M.ranges.engine_size[1]
  const kMin = M.ranges.mileage[0], kMax = M.ranges.mileage[1]

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* LEFT: Form */}
      <form onSubmit={onSubmit} className="lg:col-span-2 space-y-6">
        {/* Presets */}
        <div className="surface p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-[--color-secondary] font-semibold flex items-center gap-1">
              <RefreshCw size={16} /> Quick presets:
            </span>
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                className="px-3 py-1.5 rounded-xl text-sm border border-slate-300 text-[--color-secondary] hover:border-[--color-accent] bg-white"
                onClick={() => applyPreset(p.data)}
                title={p.label}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setForm(s => ({
                ...s,
                brand: M.brands[0],
                model: (M.models_by_brand[M.brands[0]] || [])[0] || '',
                fuel_type: M.fuel_types[0],
                transmission: M.transmissions[0],
                condition: M.conditions[0],
                year: Math.min(2018, yMax),
                engine_size: eMin,
                mileage: 30000
              }))}
              className="ml-auto px-3 py-1.5 rounded-xl text-sm border border-slate-300 text-[--color-secondary] hover:border-[--color-accent] bg-white"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Brand / Model */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="surface p-4">
            <div className="label flex items-center gap-2"><Car size={16} /> Brand</div>
            <select className="input" value={form.brand} onChange={e=>onBrandChange(e.target.value)} disabled={loading}>
              {M.brands.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div className="surface p-4">
            <div className="label flex items-center gap-2"><Car size={16} /> Model</div>
            <select className="input" value={form.model} onChange={e=>update('model', e.target.value)} disabled={loading || !modelsForBrand.length}>
              {modelsForBrand.length
                ? modelsForBrand.map(m => <option key={m} value={m}>{m}</option>)
                : <option value="">{form.brand ? 'No models listed' : 'Pick a brand'}</option>}
            </select>
          </div>
        </div>

        {/* Fuel / Transmission */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="surface p-4">
            <div className="label mb-2 flex items-center gap-2"><Fuel size={16} /> Fuel Type</div>
            <Seg value={form.fuel_type} setValue={(v)=>update('fuel_type', v)} options={M.fuel_types} ariaLabel="Fuel Type" />
          </div>
          <div className="surface p-4">
            <div className="label mb-2 flex items-center gap-2"><Settings2 size={16} /> Transmission</div>
            <Seg value={form.transmission} setValue={(v)=>update('transmission', v)} options={M.transmissions} ariaLabel="Transmission" />
          </div>
        </div>

        {/* Year / Engine / Mileage */}
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="surface p-4">
            <div className="label flex items-center gap-2"><Calendar size={16} /> Year</div>
            <input
              type="range" min={yMin} max={yMax} value={form.year}
              onChange={(e)=>update('year', Number(e.target.value))}
              className="w-full"
            />
            <div className="flex items-center justify-between mt-2 text-xs text-[--color-muted]">
              <span>{yMin}</span><span>{form.year}</span><span>{yMax}</span>
            </div>
          </div>

          <div className="surface p-4">
            <div className="label flex items-center gap-2"><Gauge size={16} /> Engine Size (L)</div>
            <input
              type="range" min={eMin} max={eMax} step="0.1" value={form.engine_size}
              onChange={(e)=>update('engine_size', Number(e.target.value))}
              className="w-full"
            />
            <div className="flex items-center justify-between mt-2 text-xs text-[--color-muted]">
              <span>{eMin.toFixed(1)} L</span><span>{form.engine_size.toFixed(1)} L</span><span>{eMax.toFixed(1)} L</span>
            </div>
          </div>

          <div className="surface p-4">
            <div className="label flex items-center gap-2"><Gauge size={16} /> Mileage (km)</div>
            <input
              type="range" min={kMin} max={kMax} step="1000" value={form.mileage}
              onChange={(e)=>update('mileage', Number(e.target.value))}
              className="w-full"
            />
            <div className="flex items-center justify-between mt-2 text-xs text-[--color-muted]">
              <span>{kMin.toLocaleString('en-IN')}</span>
              <span>{form.mileage.toLocaleString('en-IN')}</span>
              <span>{kMax.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Condition */}
        <div className="surface p-4">
          <div className="label mb-2 flex items-center gap-2"><Settings2 size={16} /> Condition</div>
          <Seg value={form.condition} setValue={(v)=>update('condition', v)} options={M.conditions} ariaLabel="Condition" />
        </div>

        {/* Submit */}
        <div className="flex items-center gap-3 pt-1">
          <button className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Predict Price'}
          </button>
          {err && <span className="text-sm text-red-600">{err}</span>}
        </div>
      </form>

      {/* RIGHT: Summary */}
      <aside className="space-y-4">
        <div className="card">
          <div className="card-inner">
            <div className="h2 mb-2">Estimate</div>
            <div className="text-3xl font-extrabold text-[--color-secondary]">
              {price !== null ? INR(price) : '—'}
            </div>
            <p className="mt-2 text-sm text-[--color-muted]">Indicative only; trained on your uploaded data.</p>
          </div>
        </div>

        <div className="surface p-4">
          <div className="h2 mb-2">Summary</div>
          <ul className="text-sm text-[--color-text] space-y-1">
            <li><b>Brand/Model:</b> {form.brand}{form.model ? ` • ${form.model}` : ''}</li>
            <li><b>Year:</b> {form.year} • <b>Engine:</b> {form.engine_size.toFixed(1)} L</li>
            <li><b>Fuel:</b> {form.fuel_type} • <b>Transmission:</b> {form.transmission}</li>
            <li><b>Mileage:</b> {form.mileage.toLocaleString('en-IN')} km</li>
            <li><b>Condition:</b> {form.condition}</li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
