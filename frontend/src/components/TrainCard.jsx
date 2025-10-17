import { useState } from 'react'
const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:4000'
const api = (p) => `${API}${p.startsWith('/') ? '' : '/'}${p}`

export default function TrainCard() {
  const [file, setFile] = useState(null)
  const [msg, setMsg] = useState('')
  const [resp, setResp] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleTrain = async (e) => {
    e.preventDefault()
    setMsg(''); setResp(null)
    if (!file) { setMsg('Pick a CSV file first.'); return }
    try {
      setLoading(true)
      const fd = new FormData()
      fd.append('file', file) // key MUST be 'file'
      const r = await fetch(api('/api/train'), { method: 'POST', body: fd })
      const txt = await r.text()
      const data = txt ? JSON.parse(txt) : {}
      setResp(data)
      setMsg(r.ok ? 'Training complete ✅' : (data?.error || data?.detail || 'Training failed'))
    } catch (e) {
      setMsg(`Error: ${String(e?.message || e)}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card">
      <h3>Train Model</h3>
      <p className="muted">Upload your dataset CSV and start training.</p>
      <div className="sp" />
      <form onSubmit={handleTrain} className="row">
        <input className="file" type="file" accept=".csv,text/csv" onChange={e=>setFile(e.target.files?.[0]||null)} />
        <button className="btn" disabled={loading}>{loading ? 'Training…' : 'Start Training'}</button>
      </form>
      {msg && <div className={`pill ${msg.includes('✅')?'ok':'err'}`} style={{marginTop:10}}>{msg}</div>}
      {resp && <pre style={{marginTop:10,background:'#0b12201a',padding:12,borderRadius:12,maxHeight:240,overflow:'auto'}}>{JSON.stringify(resp,null,2)}</pre>}
    </div>
  )
}
