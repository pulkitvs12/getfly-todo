const CARDS = [
  { key: 'pending', label: 'Pending', hint: 'Not completed yet' },
  { key: 'upcoming', label: 'Upcoming', hint: 'Due in the next 7 days' },
  { key: 'overdue', label: 'Overdue', hint: 'Past due and still open' },
  { key: 'completed', label: 'Completed', hint: 'Marked as done' },
];

export default function SummaryCards({ summary, active, onSelect }) {
  return (
    <div className="summary-grid">
      {CARDS.map((card) => (
        <button
          type="button"
          key={card.key}
          className={`summary-card summary-${card.key}${active === card.key ? ' active' : ''}`}
          onClick={() => onSelect(active === card.key ? 'all' : card.key)}
          aria-pressed={active === card.key}
        >
          <span className="summary-label">{card.label}</span>
          <span className="summary-value">{summary ? summary[card.key] : '–'}</span>
          <span className="summary-hint">{card.hint}</span>
        </button>
      ))}
    </div>
  );
}
