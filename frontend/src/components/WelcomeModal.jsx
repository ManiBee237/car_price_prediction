import { useEffect, useState } from 'react';

export default function WelcomeModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem('cp_welcome_seen');
    if (!seen) setOpen(true);
  }, []);

  const close = () => {
    localStorage.setItem('cp_welcome_seen', '1');
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)',
      display: 'grid', placeItems: 'center', zIndex: 50
    }}>
      <div className="card" style={{ width: 560, maxWidth: '90vw' }}>
        <h3>Welcome to Car Price Predictor 🚗</h3>
        <p className="muted" style={{ marginTop: 6 }}>
          Upload a CSV on the <b>Train</b> tab to populate brands/models and train a simple model.
          Then use the <b>Predict</b> tab to estimate prices. Ranges and mini-graphs help you choose realistic values.
        </p>
        <div className="sp" />
        <ol className="muted" style={{ paddingLeft: 18 }}>
          <li>Your CSV should include: brand, model, year, engine_size, fuel, transmission, condition, kms_driven, price.</li>
          <li>Don’t worry: we can handle common aliases like <i>fuel_type</i> or <i>mileage</i>.</li>
          <li>Results are indicative—great for demos &amp; prototyping.</li>
        </ol>
        <div className="sp" />
        <button className="btn" onClick={close}>Let’s go</button>
      </div>
    </div>
  );
}
