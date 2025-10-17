import {
  Layers, Network, Server, Cpu, Rocket, FileSpreadsheet, PlugZap,
  Wrench, Info, ShieldCheck, Terminal, Database, Briefcase, Lightbulb
} from "lucide-react"

const KV = ({k,v}) => (
  <div className="flex items-start gap-3">
    <span className="min-w-28 text-[--color-muted]">{k}</span>
    <span className="font-medium text-[--color-secondary]">{v}</span>
  </div>
)

const Pill = ({children}) => (
  <span className="px-2 py-1 rounded-lg border text-xs bg-white">{children}</span>
)

const Code = ({children}) => (
  <pre className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs overflow-x-auto">{children}</pre>
)

const Anchor = ({href, children}) => (
  <a className="text-[--color-secondary] underline underline-offset-4 hover:opacity-80" href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
)

export default function About() {
  const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:4000"
  const ML  = (API.replace(":4000", ":8000") === API ? "http://127.0.0.1:8000" : API.replace(":4000", ":8000"))

  return (
    <div className="space-y-6">
      {/* ─────────────── Intro ─────────────── */}
      <div className="card">
        <div className="card-inner">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="h1 mb-1">About this Project</h2>
              <p className="text-sm text-[--color-text]/80 max-w-3xl">
                The <strong>Car Price Predictor</strong> is a full-stack web application that estimates used car prices
                using real-time machine learning. It demonstrates a modern
                <strong> React + Node + FastAPI </strong> pipeline, allowing users to
                train, predict, and visualize price data with ease.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────── Tech Stack ─────────────── */}
      <div className="card">
        <div className="card-inner">
          <div className="flex items-center gap-2 mb-3">
            <Layers size={18}/> <h3 className="h2 m-0">Technology Stack</h3>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="surface p-4">
              <div className="font-semibold text-[--color-secondary] mb-1">Frontend</div>
              <div className="flex flex-wrap gap-2">
                <Pill>React</Pill><Pill>Vite</Pill><Pill>Tailwind v4</Pill><Pill>lucide-react</Pill><Pill>Recharts</Pill>
              </div>
            </div>
            <div className="surface p-4">
              <div className="font-semibold text-[--color-secondary] mb-1">Gateway API</div>
              <div className="flex flex-wrap gap-2">
                <Pill>Node.js</Pill><Pill>Express</Pill><Pill>CORS</Pill>
              </div>
            </div>
            <div className="surface p-4">
              <div className="font-semibold text-[--color-secondary] mb-1">ML Service</div>
              <div className="flex flex-wrap gap-2">
                <Pill>FastAPI</Pill><Pill>pandas</Pill><Pill>scikit-learn</Pill><Pill>joblib</Pill>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────── Uses & Applications ─────────────── */}
      <div className="card">
        <div className="card-inner">
          <div className="flex items-center gap-2 mb-3">
            <Briefcase size={18}/> <h3 className="h2 m-0">Uses & Real-World Applications</h3>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="surface p-4">
              <div className="font-semibold mb-2 text-[--color-secondary] flex items-center gap-2">
                <Lightbulb size={16}/> Business & Industry
              </div>
              <ul className="list-disc pl-5 text-sm space-y-1">
                <li><strong>Used-car dealerships</strong> can estimate fair resale or trade-in values instantly.</li>
                <li><strong>Car marketplaces</strong> can integrate it for dynamic pricing suggestions.</li>
                <li><strong>Showrooms</strong> can provide AI-assisted quotations to customers.</li>
                <li><strong>Fleet companies</strong> can evaluate depreciation trends in their vehicles.</li>
              </ul>
            </div>
            <div className="surface p-4">
              <div className="font-semibold mb-2 text-[--color-secondary] flex items-center gap-2">
                <Cpu size={16}/> Education & Research
              </div>
              <ul className="list-disc pl-5 text-sm space-y-1">
                <li><strong>Students</strong> can learn end-to-end ML deployment with real data.</li>
                <li><strong>Data-science learners</strong> can experiment with regression models and datasets.</li>
                <li><strong>Institutions</strong> can use it as a capstone or internship project for analytics study.</li>
                <li><strong>Developers</strong> can extend it for multi-model comparison and dashboard analytics.</li>
              </ul>
            </div>
          </div>
          <div className="mt-3 text-xs text-[--color-muted]">
            Beyond automobiles, this architecture can be reused for **any price-prediction workflow** — e.g. houses, bikes,
            electronics, or rental estimation systems.
          </div>
        </div>
      </div>

      {/* ─────────────── Architecture (unchanged) ─────────────── */}
      <div className="card">
        <div className="card-inner">
          <div className="flex items-center gap-2 mb-3">
            <Network size={18}/> <h3 className="h2 m-0">Architecture</h3>
          </div>
          <div className="overflow-x-auto">
            <svg width="820" height="140" viewBox="0 0 820 140">
              <rect x="10" y="20" width="200" height="100" rx="14" fill="#ffffff" stroke="#cbd5e1"/>
              <rect x="310" y="20" width="200" height="100" rx="14" fill="#ffffff" stroke="#cbd5e1"/>
              <rect x="610" y="20" width="200" height="100" rx="14" fill="#ffffff" stroke="#cbd5e1"/>

              <text x="35" y="55" fontSize="14" fill="#0f172a">Frontend (Vite)</text>
              <text x="35" y="80" fontSize="12" fill="#475569">React + Tailwind v4</text>
              <text x="35" y="100" fontSize="12" fill="#475569">http://localhost:5173</text>

              <text x="340" y="55" fontSize="14" fill="#0f172a">Gateway API</text>
              <text x="340" y="80" fontSize="12" fill="#475569">Node + Express</text>
              <text x="340" y="100" fontSize="12" fill="#475569">{API}</text>

              <text x="650" y="55" fontSize="14" fill="#0f172a">ML Service</text>
              <text x="650" y="80" fontSize="12" fill="#475569">FastAPI + sklearn</text>
              <text x="650" y="100" fontSize="12" fill="#475569">{ML}</text>

              <line x1="210" y1="70" x2="310" y2="70" stroke="#3B9797" strokeWidth="3"/>
              <line x1="510" y1="70" x2="610" y2="70" stroke="#3B9797" strokeWidth="3"/>
              <polygon points="305,70 295,64 295,76" fill="#3B9797"/>
              <polygon points="605,70 595,64 595,76" fill="#3B9797"/>
            </svg>
          </div>
        </div>
      </div>

      {/* (Keep the rest of your sections: Data schema, Run locally, Tips, Environment, etc.) */}
    </div>
  )
}
