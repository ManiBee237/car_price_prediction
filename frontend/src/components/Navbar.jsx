export default function Navbar({ tab, setTab }) {
  const Item = ({ id, label }) => (
    <button
      onClick={() => setTab(id)}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
        tab === id ? 'bg-white text-[--color-secondary]' : 'text-white/90 hover:bg-white/10'
      }`}
    >
      {label}
    </button>
  )

  return (
    <header className="sticky top-0 z-10" style={{ background: 'var(--color-secondary)' }}>
      <div className="container-box">
        {/* Center the container, then space-between the inner row */}
        <div className="mx-auto flex items-center justify-between">
          <h1 className="text-white font-bold text-xl md:text-2xl">Car Price Predictor</h1>
          <nav className="flex gap-2">
            <Item id="predict" label="Predict" />
            <Item id="train" label="Train" />
            <Item id="history" label="History" />
            <Item id="about" label="About" />
          </nav>
        </div>
      </div>
    </header>
  )
}
