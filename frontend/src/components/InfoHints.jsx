export default function InfoHints() {
  return (
    <div className="card">
      <h3>What affects price?</h3>
      <ul className="muted" style={{ marginTop: 6, paddingLeft: 18, lineHeight: 1.6 }}>
        <li><b>Year</b>: newer models often command higher prices.</li>
        <li><b>Engine size</b>: larger engines can raise price in some segments, but may trade off with mileage.</li>
        <li><b>Mileage</b>: lower mileage usually increases value.</li>
        <li><b>Fuel &amp; transmission</b>: preferences vary by market; automatics and diesels sometimes price higher.</li>
        <li><b>Condition</b>: declared condition (e.g., “Used”, “Excellent”) influences estimate.</li>
      </ul>
      <p className="muted" style={{ marginTop: 8 }}>
        Tip: stick to values your dataset covers (see graphs) for best accuracy.
      </p>
    </div>
  );
}
