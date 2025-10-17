import { useEffect, useState } from 'react'
import Navbar from './components/Navbar.jsx'
import PredictForm from './components/PredictForm.jsx'
import History from './components/History.jsx'
import Train from './components/Train.jsx'
import About from './components/About.jsx'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:4000'
const LS_KEY = 'cp_history_v1'

export default function App() {
  const [tab, setTab] = useState('predict')
  const [trainMsg, setTrainMsg] = useState('')
  const [file, setFile] = useState(null)
  const [history, setHistory] = useState([])

  // load/save history
  useEffect(() => {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) { try { setHistory(JSON.parse(raw)) } catch {} }
  }, [])
  useEffect(() => { localStorage.setItem(LS_KEY, JSON.stringify(history)) }, [history])

  const handleTrained = async (e) => {
    e.preventDefault()
    setTrainMsg('')
    const form = new FormData()
    if (file) form.append('file', file)
    try {
      const res = await fetch(`${API}/api/train`, { method: 'POST', body: form })
      const text = await res.text()
      const data = text ? JSON.parse(text) : {}
      setTrainMsg(data.message || data.error || (data.ok ? 'Trained!' : 'Training finished'))
    } catch {
      setTrainMsg('Training failed. Check API logs.')
    }
  }

  const onPredicted = (record) => setHistory(h => [record, ...h].slice(0, 200))
  const clearHistory = () => setHistory([])

  return (
    <div>
      <Navbar tab={tab} setTab={setTab} />

      <main className="container-box space-y-6">
        {tab === 'predict' && (
          <section className="card">
            <div className="card-inner">
              <div className="flex items-center justify-between mb-4">
                <h2 className="h1">Predict Car Price</h2>
                <span className="pill pill-ok hidden sm:inline">Live</span>
              </div>
              <PredictForm onPredicted={onPredicted} />
            </div>
          </section>
        )}

        {tab === 'train' && <Train />}

        {tab === 'history' && <History items={history} onClear={clearHistory} />}

        {tab === 'about' && <About />}
      </main>
    </div>
  )
}
