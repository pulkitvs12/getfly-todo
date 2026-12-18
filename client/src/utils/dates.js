const DAY_MS = 24 * 60 * 60 * 1000;

function pad(value) {
  return String(value).padStart(2, '0');
}

export function toDateTimeLocal(value) {
  const date = value ? new Date(value) : new Date();
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function defaultDueDate() {
  const date = new Date(Date.now() + DAY_MS);
  date.setHours(18, 0, 0, 0);
  return toDateTimeLocal(date);
}

export function formatDue(value) {
  return new Date(value).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function relativeDue(value, now = Date.now()) {
  const diff = new Date(value).getTime() - now;
  const abs = Math.abs(diff);
  const minutes = Math.round(abs / 60000);
  const hours = Math.round(abs / 3600000);
  const days = Math.round(abs / DAY_MS);

  let amount;
  if (minutes < 60) amount = `${Math.max(minutes, 1)} min`;
  else if (hours < 24) amount = `${hours} hr`;
  else amount = `${days} day${days === 1 ? '' : 's'}`;

  return diff >= 0 ? `in ${amount}` : `${amount} ago`;
}

export function taskState(task, now = Date.now()) {
  if (task.completed) return 'completed';
  const due = new Date(task.dueDate).getTime();
  if (due < now) return 'overdue';
  if (due - now <= 7 * DAY_MS) return 'upcoming';
  return 'pending';
}
