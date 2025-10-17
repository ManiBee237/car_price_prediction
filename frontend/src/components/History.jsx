import { useEffect, useMemo, useState } from 'react'
import {
  Download, Trash2, Filter, Search, RefreshCw, ChevronLeft, ChevronRight
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  AreaChart, Area, ScatterChart, Scatter, ZAxis, PieChart, Pie, Cell, Legend
} from 'recharts'

const INR = (n) => `₹ ${Math.round(n).toLocaleString('en-IN')}`
const COLORS = ['#BF092F','#16476A','#3B9797','#0ea5e9','#22c55e','#f59e0b']

/** ---------- helpers ---------- */
function computeStats(list) {
  if (!list.length) return null
  const prices = [...list.map(i => i.price)].sort((a,b)=>a-b)
  const avg = prices.reduce((a,b)=>a+b,0)/prices.length
  const mid = Math.floor(prices.length/2)
  const median = prices.length % 2 ? prices[mid] : (prices[mid-1]+prices[mid])/2
  return { count: list.length, avg, median, min: prices[0], max: prices[prices.length-1] }
}
const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort()

function lineOverTime(items) {
  return [...items].sort((a,b)=>a.ts-b.ts).map((it, i) => ({
    idx: i+1, price: it.price, when: new Date(it.ts).toLocaleString()
  }))
}
function byYearAvg(items) {
  const map = new Map()
  items.forEach(it => {
    if (!it.year) return
    const y = Number(it.year)
    const v = map.get(y) || { year: y, total: 0, n: 0 }
    v.total += it.price; v.n += 1; map.set(y, v)
  })
  return [...map.values()].sort((a,b)=>a.year-b.year).map(v => ({ year: v.year, avg: v.total/v.n }))
}
function scatterMileage(items) {
  return items
    .filter(it => typeof it.kms === 'number' && typeof it.price === 'number')
    .map(it => ({ x: it.kms, y: it.price, fuel: it.fuel || 'N/A' }))
}
function pieByFuel(items) {
  const map = new Map()
  items.forEach(it => map.set(it.fuel || 'N/A', (map.get(it.fuel || 'N/A') || 0) + 1))
  return [...map.entries()].map(([name, value]) => ({ name, value }))
}

function toCSV(rows) {
  const cols = ['brand','model','fuel','transmission','condition','year','engine_size','kms','price','ts']
  const header = cols.join(',')
  const body = rows.map(r => cols.map(k => {
    const v = r[k] ?? ''
    return typeof v === 'string' && v.includes(',') ? `"${v.replace(/"/g,'""')}"` : v
  }).join(',')).join('\n')
  return `${header}\n${body}`
}

export default function History({ items = [], onClear, onReplace }) {
  // if parent didn't pass onReplace, we keep a local copy (so delete works)
  const [local, setLocal] = useState(items)
  useEffect(() => { setLocal(items) }, [items])
  const setRows = (rows) => (onReplace ? onReplace(rows) : setLocal(rows))
  const rows = onReplace ? items : local

  /** --------- filters ---------- */
  const brands = useMemo(() => uniq(rows.map(r => r.brand)), [rows])
  const fuels = useMemo(() => uniq(rows.map(r => r.fuel)), [rows])
  const trans = useMemo(() => uniq(rows.map(r => r.transmission)), [rows])
  const yearMin = useMemo(() => Math.min(...rows.map(r=>Number(r.year)||9999), 9999) || 2000, [rows])
  const yearMax = useMemo(() => Math.max(...rows.map(r=>Number(r.year)||0), 0) || new Date().getFullYear(), [rows])

  const [q, setQ] = useState('')
  const [fBrand, setFBrand] = useState('')
  const [fFuel, setFFuel] = useState('')
  const [fTrans, setFTrans] = useState('')
  const [yMin, setYMin] = useState(yearMin)
  const [yMax, setYMax] = useState(yearMax)

  useEffect(() => { setYMin(yearMin); setYMax(yearMax) }, [yearMin, yearMax])

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase()
    return rows.filter(r => {
      if (fBrand && r.brand !== fBrand) return false
      if (fFuel && r.fuel !== fFuel) return false
      if (fTrans && r.transmission !== fTrans) return false
      const y = Number(r.year) || 0
      if (y && (y < yMin || y > yMax)) return false
      if (!qq) return true
      const hay = [r.brand, r.model, r.fuel, r.transmission, r.condition].join(' ').toLowerCase()
      return hay.includes(qq)
    })
  }, [rows, q, fBrand, fFuel, fTrans, yMin, yMax])

  /** -------- pagination -------- */
  const [page, setPage] = useState(1)
  const pageSize = 10
  const maxPage = Math.max(1, Math.ceil(filtered.length / pageSize))
  useEffect(() => { if (page > maxPage) setPage(maxPage) }, [filtered.length, maxPage, page])
  const paged = useMemo(() => filtered.slice((page-1)*pageSize, page*pageSize), [filtered, page])

  /** -------- selection / actions -------- */
  const [selected, setSelected] = useState(new Set())
  useEffect(() => { setSelected(new Set()) }, [filtered]) // reset on filter change

  const toggleSelect = (ts) => {
    const s = new Set(selected)
    s.has(ts) ? s.delete(ts) : s.add(ts)
    setSelected(s)
  }
  const deleteSelected = () => {
    if (selected.size === 0) return
    const keep = rows.filter(r => !selected.has(r.ts))
    setRows(keep)
    setSelected(new Set())
  }
  const exportCSV = () => {
    const csv = toCSV(filtered.length ? filtered : rows)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'car_price_history.csv'
    document.body.appendChild(a); a.click(); a.remove()
    URL.revokeObjectURL(url)
  }

  /** -------- analytics -------- */
  const stats = useMemo(() => computeStats(filtered), [filtered])
  const lineData = useMemo(() => lineOverTime(filtered), [filtered])
  const areaData = useMemo(() => byYearAvg(filtered), [filtered])
  const scatterData = useMemo(() => scatterMileage(filtered), [filtered])
  const pieData = useMemo(() => pieByFuel(filtered), [filtered])

  return (
    <section className="space-y-6">
      {/* Toolbar */}
      <div className="card">
        <div className="card-inner space-y-4">
          <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
            <h2 className="h1">History</h2>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-ghost" onClick={() => { setQ(''); setFBrand(''); setFFuel(''); setFTrans(''); setYMin(yearMin); setYMax(yearMax) }}>
                <RefreshCw size={16}/> Reset filters
              </button>
              <button className="btn btn-ghost" onClick={exportCSV}>
                <Download size={16}/> Export CSV
              </button>
              <button className="btn btn-ghost text-red-600" onClick={deleteSelected} disabled={selected.size===0}>
                <Trash2 size={16}/> Delete selected
              </button>
              <button className="btn btn-ghost" onClick={onClear}>
                <Trash2 size={16}/> Clear all
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="surface p-4">
            <div className="flex flex-col lg:flex-row gap-3 lg:items-end">
              <div className="flex-1">
                <div className="label flex items-center gap-2"><Search size={16}/> Search</div>
                <input className="input" placeholder="Brand, model, fuel…" value={q} onChange={e=>setQ(e.target.value)} />
              </div>

              <div className="grid sm:grid-cols-3 gap-3 flex-1">
                <div>
                  <div className="label flex items-center gap-2"><Filter size={16}/> Brand</div>
                  <select className="input" value={fBrand} onChange={e=>setFBrand(e.target.value)}>
                    <option value="">All</option>
                    {brands.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <div className="label flex items-center gap-2"><Filter size={16}/> Fuel</div>
                  <select className="input" value={fFuel} onChange={e=>setFFuel(e.target.value)}>
                    <option value="">All</option>
                    {fuels.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <div className="label flex items-center gap-2"><Filter size={16}/> Transmission</div>
                  <select className="input" value={fTrans} onChange={e=>setFTrans(e.target.value)}>
                    <option value="">All</option>
                    {trans.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex-1">
                <div className="label">Year range</div>
                <div className="flex items-center gap-3">
                  <input type="number" className="input" value={yMin} min={yearMin} max={yMax} onChange={e=>setYMin(Number(e.target.value||yearMin))}/>
                  <span className="text-[--color-muted]">to</span>
                  <input type="number" className="input" value={yMax} min={yMin} max={yearMax} onChange={e=>setYMax(Number(e.target.value||yearMax))}/>
                </div>
              </div>
            </div>
          </div>

          {/* Stat cards */}
          {stats ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="surface p-4">
                <div className="text-sm text-[--color-muted]">Predictions</div>
                <div className="text-2xl font-bold text-[--color-secondary]">{stats.count}</div>
              </div>
              <div className="surface p-4">
                <div className="text-sm text-[--color-muted]">Average Price</div>
                <div className="text-2xl font-bold text-[--color-secondary]">{INR(stats.avg)}</div>
              </div>
              <div className="surface p-4">
                <div className="text-sm text-[--color-muted]">Median</div>
                <div className="text-2xl font-bold text-[--color-secondary]">{INR(stats.median)}</div>
              </div>
              <div className="surface p-4">
                <div className="text-sm text-[--color-muted]">Range</div>
                <div className="text-2xl font-bold text-[--color-secondary]">{INR(stats.min)} – {INR(stats.max)}</div>
              </div>
            </div>
          ) : (
            <div className="text-[--color-muted]">No data yet.</div>
          )}
        </div>
      </div>

      {/* Charts (no bar charts) */}
      {/* {filtered.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="card-inner">
              <div className="h2 mb-2">Price over time</div>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <LineChart data={lineData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="idx" tickFormatter={(v)=>`#${v}`} />
                    <YAxis tickFormatter={(v)=>`${Math.round(v/100000)}L`} />
                    <Tooltip formatter={(v)=>INR(v)} />
                    <Line type="monotone" dataKey="price" stroke="#BF092F" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-inner">
              <div className="h2 mb-2">Average price by year</div>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <AreaChart data={areaData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis tickFormatter={(v)=>`${Math.round(v/100000)}L`} />
                    <Tooltip formatter={(v)=>INR(v)} />
                    <Area type="monotone" dataKey="avg" stroke="#16476A" fill="#16476A" fillOpacity={0.15} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-inner">
              <div className="h2 mb-2">Mileage vs Price</div>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" dataKey="x" name="Kms" unit=" km" />
                    <YAxis type="number" dataKey="y" name="Price" tickFormatter={(v)=>`${Math.round(v/100000)}L`} />
                    <ZAxis range={[60,60]} />
                    <Tooltip formatter={(v, n)=> n==='x' ? `${v.toLocaleString()} km` : INR(v)} />
                    <Legend />
                    {Array.from(new Set(scatterData.map(d=>d.fuel))).map((fuel, i) => (
                      <Scatter key={fuel} name={fuel} data={scatterData.filter(d => d.fuel === fuel)} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-inner">
              <div className="h2 mb-2">Predictions by fuel</div>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie dataKey="value" data={pieData} cx="50%" cy="50%" outerRadius={80} label>
                      {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Legend />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )} */}

      {/* Table */}
      {filtered.length > 0 && (
        <div className="card">
          <div className="card-inner">
            <div className="h2 mb-2">Records</div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-[--color-muted]">
                    <th className="py-2 pr-4">Sel</th>
                    <th className="py-2 pr-4">When</th>
                    <th className="py-2 pr-4">Brand</th>
                    <th className="py-2 pr-4">Model</th>
                    <th className="py-2 pr-4">Fuel</th>
                    <th className="py-2 pr-4">Trans</th>
                    <th className="py-2 pr-4">Year</th>
                    <th className="py-2 pr-4">Engine</th>
                    <th className="py-2 pr-4">Kms</th>
                    <th className="py-2 pr-0 text-right">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((it) => (
                    <tr key={it.ts} className="border-t">
                      <td className="py-2 pr-4">
                        <input
                          type="checkbox"
                          checked={selected.has(it.ts)}
                          onChange={() => toggleSelect(it.ts)}
                        />
                      </td>
                      <td className="py-2 pr-4">{new Date(it.ts).toLocaleString()}</td>
                      <td className="py-2 pr-4">{it.brand}</td>
                      <td className="py-2 pr-4">{it.model}</td>
                      <td className="py-2 pr-4">{it.fuel}</td>
                      <td className="py-2 pr-4">{it.transmission}</td>
                      <td className="py-2 pr-4">{it.year}</td>
                      <td className="py-2 pr-4">{Number(it.engine_size).toFixed(1)} L</td>
                      <td className="py-2 pr-4">{Number(it.kms).toLocaleString('en-IN')}</td>
                      <td className="py-2 pl-4 text-right font-semibold">{INR(it.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-4 flex items-center justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page===1}>
                <ChevronLeft size={16}/> Prev
              </button>
              <span className="text-sm text-[--color-muted]">Page {page} / {maxPage}</span>
              <button className="btn btn-ghost" onClick={() => setPage(p => Math.min(maxPage, p+1))} disabled={page===maxPage}>
                Next <ChevronRight size={16}/>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
