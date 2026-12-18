import { useState } from 'react';
import Modal from './Modal';
import FormField from './FormField';
import { defaultDueDate, toDateTimeLocal } from '../utils/dates';

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export default function TaskFormModal({ task, onSubmit, onClose }) {
  const isEdit = Boolean(task);
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    priority: task?.priority || 'medium',
    dueDate: task ? toDateTimeLocal(task.dueDate) : defaultDueDate(),
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.title.trim()) next.title = 'Title is required';
    else if (form.title.trim().length > 120) next.title = 'Title must be at most 120 characters';
    if (form.description.length > 2000) next.description = 'Description must be at most 2000 characters';
    if (!form.dueDate || Number.isNaN(new Date(form.dueDate).getTime())) {
      next.dueDate = 'Pick a due date and time';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        dueDate: new Date(form.dueDate).toISOString(),
      });
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal title={isEdit ? 'Edit task' : 'New task'} onClose={saving ? () => {} : onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {formError && <div className="alert alert-error">{formError}</div>}
          <FormField
            id="task-title"
            label="Title"
            value={form.title}
            onChange={update('title')}
            error={errors.title}
            maxLength={120}
            placeholder="What needs to be done?"
          />
          <FormField
            id="task-description"
            label="Description"
            as="textarea"
            rows={4}
            value={form.description}
            onChange={update('description')}
            error={errors.description}
            maxLength={2000}
            placeholder="Add details, links or notes (optional)"
            hint={`${form.description.length}/2000`}
          />
          <div className="field-row">
            <FormField id="task-priority" label="Priority" error={errors.priority}>
              <div className="segmented" role="radiogroup" aria-label="Priority">
                {PRIORITIES.map((option) => (
                  <button
                    type="button"
                    key={option.value}
                    role="radio"
                    aria-checked={form.priority === option.value}
                    className={`segment priority-${option.value}${form.priority === option.value ? ' active' : ''}`}
                    onClick={() => setForm((prev) => ({ ...prev, priority: option.value }))}
                  >
                    <span className="dot" />
                    {option.label}
                  </button>
                ))}
              </div>
            </FormField>
            <FormField
              id="task-due"
              label="Due date & time"
              type="datetime-local"
              value={form.dueDate}
              onChange={update('dueDate')}
              error={errors.dueDate}
            />
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
