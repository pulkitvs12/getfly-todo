export default function FormField({ label, error, hint, id, as = 'input', children, ...props }) {
  const Control = as;
  return (
    <div className={`field${error ? ' field-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children || <Control id={id} aria-invalid={Boolean(error)} {...props} />}
      {error ? <p className="field-message">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}
