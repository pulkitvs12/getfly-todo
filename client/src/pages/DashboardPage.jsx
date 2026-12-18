import { useCallback, useEffect, useState } from 'react';
import { taskApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import SummaryCards from '../components/SummaryCards';
import TaskItem from '../components/TaskItem';
import TaskFormModal from '../components/TaskFormModal';
import ConfirmDialog from '../components/ConfirmDialog';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
];

const SORT_OPTIONS = [
  { value: 'dueDate', label: 'Due date (soonest)' },
  { value: '-dueDate', label: 'Due date (latest)' },
  { value: 'priority', label: 'Priority (high first)' },
  { value: '-priority', label: 'Priority (low first)' },
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: 'title', label: 'Title (A–Z)' },
];

const EMPTY_MESSAGES = {
  all: 'No tasks yet. Create your first task to get started.',
  pending: 'Nothing pending. Nice work!',
  upcoming: 'Nothing due in the next 7 days.',
  overdue: 'No overdue tasks. You are on track.',
  completed: 'No completed tasks yet.',
};

function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const notify = useToast();
  const [filters, setFilters] = useState({ status: 'all', priority: 'all', sort: 'dueDate' });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      taskApi.list({ ...filters, search: debouncedSearch.trim() }),
      taskApi.summary(),
    ])
      .then(([listData, summaryData]) => {
        if (!active) return;
        setTasks(listData.tasks);
        setSummary(summaryData);
        setError('');
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [filters, debouncedSearch, reloadKey]);

  const setFilter = (key) => (value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const handleSave = async (payload) => {
    if (editing === 'new') {
      await taskApi.create(payload);
      notify('Task created');
    } else {
      await taskApi.update(editing.id, payload);
      notify('Task updated');
    }
    setEditing(null);
    refresh();
  };

  const handleToggle = async (task) => {
    try {
      await taskApi.setStatus(task.id, !task.completed);
      notify(task.completed ? 'Task reopened' : 'Task completed');
      refresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await taskApi.remove(deleting.id);
      notify('Task deleted');
      setDeleting(null);
      refresh();
    } catch (err) {
      notify(err.message, 'error');
      setDeleting(null);
    }
  };

  const hasFilters = filters.status !== 'all' || filters.priority !== 'all' || debouncedSearch.trim();

  const clearFilters = () => {
    setFilters((prev) => ({ ...prev, status: 'all', priority: 'all' }));
    setSearch('');
  };

  return (
    <div className="dashboard">
      <section className="page-header">
        <div>
          <p className="eyebrow">{greeting()}, {user.name.split(' ')[0]}</p>
          <h1>My tasks</h1>
          {summary && (
            <p className="muted">
              {summary.total === 0
                ? 'Your list is empty.'
                : `${summary.pending} open of ${summary.total} total${
                    summary.overdue ? ` · ${summary.overdue} overdue` : ''
                  }`}
            </p>
          )}
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          New task
        </button>
      </section>

      <SummaryCards summary={summary} active={filters.status} onSelect={setFilter('status')} />

      <section className="panel">
        <div className="toolbar">
          <div className="tabs" role="tablist">
            {STATUS_TABS.map((tab) => (
              <button
                type="button"
                role="tab"
                key={tab.value}
                aria-selected={filters.status === tab.value}
                className={`tab${filters.status === tab.value ? ' active' : ''}`}
                onClick={() => setFilter('status')(tab.value)}
              >
                {tab.label}
                {summary && tab.value !== 'all' && <span className="tab-count">{summary[tab.value]}</span>}
                {summary && tab.value === 'all' && <span className="tab-count">{summary.total}</span>}
              </button>
            ))}
          </div>

          <div className="toolbar-controls">
            <div className="search">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                placeholder="Search title or description"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search tasks"
                maxLength={100}
              />
            </div>
            <select
              value={filters.priority}
              onChange={(event) => setFilter('priority')(event.target.value)}
              aria-label="Filter by priority"
            >
              <option value="all">All priorities</option>
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>
            <select
              value={filters.sort}
              onChange={(event) => setFilter('sort')(event.target.value)}
              aria-label="Sort tasks"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="alert alert-error">
            {error}{' '}
            <button type="button" className="link-btn" onClick={refresh}>
              Try again
            </button>
          </div>
        )}

        {loading && tasks.length === 0 ? (
          <div className="list-loading">
            <span className="spinner" aria-label="Loading tasks" />
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
              <rect x="10" y="8" width="44" height="50" rx="8" fill="none" stroke="currentColor" strokeWidth="3" />
              <path d="M22 26h20M22 36h20M22 46h12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <p>{hasFilters ? 'No tasks match your search or filters.' : EMPTY_MESSAGES[filters.status]}</p>
            {hasFilters ? (
              <button type="button" className="btn btn-ghost" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              filters.status === 'all' && (
                <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
                  Create a task
                </button>
              )
            )}
          </div>
        ) : (
          <ul className={`task-list${loading ? ' is-refreshing' : ''}`}>
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={handleToggle}
                onEdit={setEditing}
                onDelete={setDeleting}
              />
            ))}
          </ul>
        )}
      </section>

      {editing && (
        <TaskFormModal
          task={editing === 'new' ? null : editing}
          onSubmit={handleSave}
          onClose={() => setEditing(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete task?"
          message={`"${deleting.title}" will be permanently deleted. This cannot be undone.`}
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
