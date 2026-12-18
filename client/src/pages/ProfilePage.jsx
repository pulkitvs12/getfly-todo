import { useState } from 'react';
import { userApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import FormField from '../components/FormField';
import { compact, validateEmail, validateName, validatePassword } from '../utils/validation';

function ProfileForm() {
  const { user, setUser } = useAuth();
  const notify = useToast();
  const [form, setForm] = useState({ name: user.name, email: user.email });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const dirty = form.name.trim() !== user.name || form.email.trim().toLowerCase() !== user.email;

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = compact({ name: validateName(form.name), email: validateEmail(form.email) });
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const data = await userApi.update({ name: form.name.trim(), email: form.email.trim() });
      setUser(data.user);
      setForm({ name: data.user.name, email: data.user.email });
      notify('Profile updated');
    } catch (err) {
      setFormError(err.message);
      setErrors(err.errors || {});
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="panel card-form" onSubmit={handleSubmit} noValidate>
      <div className="card-form-header">
        <h2>Profile details</h2>
        <p className="muted">Update the name and email linked to your account.</p>
      </div>
      {formError && <div className="alert alert-error">{formError}</div>}
      <FormField
        id="profile-name"
        label="Full name"
        autoComplete="name"
        value={form.name}
        onChange={update('name')}
        error={errors.name}
      />
      <FormField
        id="profile-email"
        label="Email"
        type="email"
        autoComplete="email"
        value={form.email}
        onChange={update('email')}
        error={errors.email}
      />
      <div className="card-form-footer">
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!dirty || saving}
          onClick={() => {
            setForm({ name: user.name, email: user.email });
            setErrors({});
            setFormError('');
          }}
        >
          Reset
        </button>
        <button type="submit" className="btn btn-primary" disabled={!dirty || saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const { startSession } = useAuth();
  const notify = useToast();
  const empty = { currentPassword: '', newPassword: '', confirmPassword: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = compact({
      currentPassword: form.currentPassword ? undefined : 'Current password is required',
      newPassword:
        validatePassword(form.newPassword) ||
        (form.newPassword === form.currentPassword ? 'New password must be different' : undefined),
      confirmPassword: form.confirmPassword !== form.newPassword ? 'Passwords do not match' : undefined,
    });
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const data = await userApi.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      startSession(data);
      setForm(empty);
      notify('Password changed. Other sessions have been signed out.');
    } catch (err) {
      setFormError(err.message);
      setErrors(err.errors || {});
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="panel card-form" onSubmit={handleSubmit} noValidate>
      <div className="card-form-header">
        <h2>Change password</h2>
        <p className="muted">Changing your password signs you out on every other device.</p>
      </div>
      {formError && <div className="alert alert-error">{formError}</div>}
      <FormField
        id="current-password"
        label="Current password"
        type="password"
        autoComplete="current-password"
        value={form.currentPassword}
        onChange={update('currentPassword')}
        error={errors.currentPassword}
      />
      <FormField
        id="new-password"
        label="New password"
        type="password"
        autoComplete="new-password"
        value={form.newPassword}
        onChange={update('newPassword')}
        error={errors.newPassword}
        hint="At least 8 characters, with a letter and a number"
      />
      <FormField
        id="confirm-password"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        value={form.confirmPassword}
        onChange={update('confirmPassword')}
        error={errors.confirmPassword}
      />
      <div className="card-form-footer">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Updating…' : 'Update password'}
        </button>
      </div>
    </form>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const memberSince = new Date(user.createdAt).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="profile">
      <section className="page-header">
        <div>
          <p className="eyebrow">Account</p>
          <h1>Your profile</h1>
          <p className="muted">Member since {memberSince}</p>
        </div>
      </section>
      <div className="profile-grid">
        <ProfileForm />
        <PasswordForm />
      </div>
    </div>
  );
}
