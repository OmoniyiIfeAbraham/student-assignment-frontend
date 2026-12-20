import { useState } from 'react';
import { api, message } from '../quizApi';

export default function EditStudentForm({ student, onCancel, onSaved }) {
  const [form, setForm] = useState({ displayName: student.displayName, username: student.username, email: student.email || '', active: student.active, legacyStudentName: student.legacyStudentName || '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const save = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await api.patch(`/auth/admin/students/${student._id}`, form);
      onSaved(response.data.student);
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  };
  return <section className="student-edit-panel" aria-label="Edit student account">
    <span className="eyebrow">Account settings</span><h3>Edit student</h3>
    {error && <div className="notice error" role="alert">{error}</div>}
    <form className="quiz-form" onSubmit={save}>
      <label>Display name<input value={form.displayName} onChange={e => update('displayName', e.target.value)} required maxLength={100}/></label>
      <label>Username<input value={form.username} onChange={e => update('username', e.target.value)} required pattern="[a-zA-Z0-9._-]{3,40}" autoComplete="off"/></label>
      <label>Email (optional)<input type="email" value={form.email} onChange={e => update('email', e.target.value)}/></label>
      <label>Account status<select value={String(form.active)} onChange={e => update('active', e.target.value === 'true')}><option value="true">Active</option><option value="false">Inactive</option></select></label>
      <label>Legacy assignment link<select value={form.legacyStudentName} onChange={e => update('legacyStudentName', e.target.value)}><option value="">None</option><option value="harold">Harold</option><option value="hera">Hera</option></select></label>
      <label>New password (optional)<input type="password" autoComplete="new-password" minLength={3} value={form.password} onChange={e => update('password', e.target.value)}/><small>Leave blank to keep the current password. New passwords need 3 characters.</small></label>
      <div className="quiz-actions"><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button><button type="button" className="button button-secondary" disabled={busy} onClick={onCancel}>Cancel</button></div>
    </form>
  </section>;
}
