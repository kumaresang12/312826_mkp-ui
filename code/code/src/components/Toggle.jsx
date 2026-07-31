// Reusable toggle switch matching the mockups.
export function Toggle({ on, onChange, ariaLabel }) {
  return (
    <label className="tog" aria-label={ariaLabel} onClick={(e) => e.stopPropagation()}>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className={`tog-track ${on ? 'on' : ''}`} />
      <span className={`tog-thumb ${on ? 'on' : ''}`} />
    </label>
  );
}
