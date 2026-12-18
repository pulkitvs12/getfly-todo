import { useState } from 'react';
import { formatDue, relativeDue, taskState } from '../utils/dates';

const STATE_LABELS = {
  completed: 'Completed',
  overdue: 'Overdue',
  upcoming: 'Due soon',
  pending: 'Pending',
};

export default function TaskItem({ task, onToggle, onEdit, onDelete }) {
  const [toggling, setToggling] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const state = taskState(task);

  const handleToggle = async () => {
    setToggling(true);
    try {
      await onToggle(task);
    } finally {
      setToggling(false);
    }
  };

  const longDescription = task.description && task.description.length > 160;

  return (
    <li className={`task task-${state}`}>
      <button
        type="button"
        className={`check${task.completed ? ' checked' : ''}`}
        onClick={handleToggle}
        disabled={toggling}
        aria-label={task.completed ? 'Reopen task' : 'Mark task as complete'}
        title={task.completed ? 'Reopen task' : 'Mark as complete'}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div className="task-body">
        <div className="task-heading">
          <h3 className="task-title">{task.title}</h3>
          <span className={`badge priority-${task.priority}`}>
            <span className="dot" />
            {task.priority}
          </span>
        </div>

        {task.description && (
          <p className={`task-description${expanded ? ' expanded' : ''}`}>
            {task.description}
            {longDescription && (
              <button type="button" className="link-btn" onClick={() => setExpanded((value) => !value)}>
                {expanded ? 'Show less' : 'Show more'}
              </button>
            )}
          </p>
        )}

        <div className="task-meta">
          <span className={`state state-${state}`}>{STATE_LABELS[state]}</span>
          <span className="meta-item" title={formatDue(task.dueDate)}>
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M12 7v5l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>
              {formatDue(task.dueDate)}
              {!task.completed && <span className="muted"> · {relativeDue(task.dueDate)}</span>}
            </span>
          </span>
          {task.completed && task.completedAt && (
            <span className="meta-item muted">Done {relativeDue(task.completedAt)}</span>
          )}
        </div>
      </div>

      <div className="task-actions">
        <button type="button" className="icon-btn" onClick={() => onEdit(task)} aria-label="Edit task" title="Edit">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        </button>
        <button type="button" className="icon-btn danger" onClick={() => onDelete(task)} aria-label="Delete task" title="Delete">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </li>
  );
}
