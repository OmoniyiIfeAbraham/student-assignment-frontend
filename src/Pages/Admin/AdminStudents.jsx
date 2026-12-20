import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, LogOut, Plus, Users } from 'lucide-react';
import { api, message } from '../../quizApi';
import EditStudentForm from '../../Components/EditStudentForm';
import NotificationCenter, { disconnectPush } from '../../Components/NotificationCenter';
import '../../quiz.css';

const blank = { displayName: '', username: '', password: '', email: '', legacyStudentName: '' };
const date = value => value ? new Date(value).toLocaleDateString('en-NG', { dateStyle: 'medium' }) : '—';

export default function AdminStudents() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]), [selectedId, setSelectedId] = useState(''), [detail, setDetail] = useState(null);
  const [form, setForm] = useState(blank), [showForm, setShowForm] = useState(false), [created, setCreated] = useState(null);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const load = useCallback(async () => {
    try {
      const response = await api.get('/auth/admin/students', { params: { all: 'true' } });
      setStudents(response.data.students);
      if (selectedId) {
        const selected = await api.get(`/auth/admin/students/${selectedId}`);
        setDetail(selected.data);
      } else if (response.data.students.length) setSelectedId(response.data.students[0]._id);
    } catch (e) { setError(message(e)); }
    finally { setLoading(false); }
  }, [selectedId]);
  useEffect(() => { if (!localStorage.getItem('adminToken')) navigate('/admin/login'); else load(); }, [navigate, load]);
  useEffect(() => {
    if (!selectedId) { setDetail(null); return; }
    let live = true;
    api.get(`/auth/admin/students/${selectedId}`).then(response => { if (live) setDetail(response.data); }).catch(e => { if (live) setError(message(e)); });
    return () => { live = false; };
  }, [selectedId]);
  const create = async event => {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true);
    try {
      const result = await api.post('/auth/admin/students', form);
      setCreated({ username: result.data.student.username, password: form.password });
      setForm(blank); setShowForm(false); setNotice('Student account created. Share the credentials with the student.');
      setSelectedId(result.data.student.id);
      await load();
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  };
  const [editingId, setEditingId] = useState('');
  const profile = detail?.student;
  const updated = async student => {
    setEditingId(''); setNotice('Student details updated.'); setError('');
    setStudents(current => current.map(item => item._id === student.id ? { ...item, ...student } : item));
    try { const response = await api.get('/auth/admin/students/' + student.id); setDetail(response.data); } catch (e) { setError(message(e)); }
  };
  return <div className="site-shell"><header className="site-header"><Link className="brand" to="/"><span className="brand-mark"><BookOpen size={21} /></span>Assignment <strong>Hub</strong></Link><div className="header-actions"><NotificationCenter role="admin" /><Link className="text-button" to="/admin">Assignments</Link><Link className="text-button" to="/admin/quizzes">Quizzes</Link><button className="text-button" onClick={async () => { await disconnectPush('admin'); localStorage.removeItem('adminToken'); localStorage.removeItem('adminLoggedIn'); navigate('/'); }}><LogOut size={16} /> Sign out</button></div></header><main className="dashboard-main quiz-page"><Link className="back-link" to="/admin"><ArrowLeft size={16} /> Instructor dashboard</Link><section className="page-intro"><div><span className="eyebrow">Instructor workspace / Students</span><h1>Student accounts</h1><p>Create login accounts, link existing assignments and review each student’s learning activity.</p></div><button className="button button-primary" onClick={() => { setShowForm(value => !value); setCreated(null); }}><Plus size={17} /> {showForm ? 'Close form' : 'Add student'}</button></section>{error && <div className="notice error" role="alert">{error}</div>}{notice && <div className="notice success" role="status">{notice}</div>}{created && <section className="quiz-panel credential-receipt"><h2>Share these sign-in details once</h2><p>Save these credentials for the student. Passwords cannot be viewed again.</p><div className="quiz-meta"><strong>Username: {created.username}</strong><strong>Temporary password: {created.password}</strong></div><button className="button button-plain" onClick={() => setCreated(null)}>Dismiss</button></section>}{showForm && <section className="editor-panel"><div className="panel-heading"><div><span className="eyebrow">New account</span><h2>Create a student login</h2></div></div><form className="quiz-form" onSubmit={create}><div className="form-row"><label>Student display name<input autoComplete="name" value={form.displayName} onChange={e => setForm({ ...form, displayName: e.target.value })} required maxLength={100} /></label><label>Username<input autoComplete="username" pattern="[a-zA-Z0-9._-]{3,40}" title="Use 3–40 letters, numbers, dots, underscores or hyphens" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required /></label></div><div className="form-row"><label>Initial password<input type="password" autoComplete="new-password" minLength={3} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required /><small>At least 3 characters. It will be shown once after creation.</small></label><label>Email (optional)<input type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label></div><label>Existing assignment link<select value={form.legacyStudentName} onChange={e => setForm({ ...form, legacyStudentName: e.target.value })}><option value="">No legacy assignments</option>{['harold', 'hera'].filter(name => !students.some(student => student.active && student.legacyStudentName === name)).map(name => <option key={name} value={name}>Link existing {name === 'harold' ? 'Harold' : 'Hera'} assignments</option>)}</select><small>Choose this when the account should inherit older assignments created under that student name.</small></label><button className="button button-primary" disabled={busy}>{busy ? 'Creating…' : 'Create student account'}</button></form></section>}<div className="student-admin-layout"><section className="quiz-panel"><div className="section-topline"><h2><Users size={20} /> Students ({students.length})</h2></div>{loading ? <div className="empty-state">Loading students…</div> : students.length ? <div className="student-directory">{students.map(student => <button key={student._id} className={`student-directory-row ${selectedId === student._id ? 'selected' : ''}`} onClick={() => { setSelectedId(student._id); setCreated(null); }}><span className="student-directory-avatar">{student.displayName.slice(0, 1).toUpperCase()}</span><span className="student-directory-copy"><strong>{student.displayName}</strong><small>@{student.username} · {student.active ? 'Active' : 'Inactive'}</small></span></button>)}</div> : <div className="empty-state"><h3>No student accounts yet</h3><p>Create an account so students can sign in.</p></div>}</section><section className="quiz-panel student-detail-panel">{profile ? <><span className="eyebrow">Student profile</span><h2>{profile.displayName}</h2>{editingId === profile._id ? <EditStudentForm key={profile._id} student={profile} onCancel={() => setEditingId('')} onSaved={updated} /> : <button className="button button-secondary student-edit-button" onClick={() => setEditingId(profile._id)}>Edit student details</button>}<dl className="student-details"><dt>Username</dt><dd>{profile.username}</dd><dt>Email</dt><dd>{profile.email || 'Not provided'}</dd><dt>Account status</dt><dd>{profile.active ? 'Active' : 'Inactive'}</dd><dt>Account created</dt><dd>{date(profile.createdAt)}</dd><dt>Linked legacy assignments</dt><dd>{profile.legacyStudentName || 'None'}</dd></dl><div className="quiz-metrics"><div><strong>{detail.assignmentCount}</strong><span>Assignments</span></div><div><strong>{detail.quizzes.length}</strong><span>Quizzes</span></div><div><strong>{detail.attempts.length}</strong><span>Quiz attempts</span></div></div><h3>Assigned quizzes</h3>{detail.quizzes.length ? detail.quizzes.map(quiz => <div className="student-detail-row" key={quiz._id}><strong>{quiz.title}</strong><span>{quiz.status} · {quiz.questionCount} questions · {quiz.durationMinutes} min</span></div>) : <p className="field-help">No quizzes assigned.</p>}<h3>Recent attempts</h3>{detail.attempts.length ? detail.attempts.slice(0, 10).map(attempt => <div className="student-detail-row" key={attempt._id}><strong>{attempt.quiz?.title || 'Quiz'} · attempt {attempt.attemptNumber}</strong><span>{attempt.status} · {attempt.gradingStatus} · {attempt.resultStatus}{attempt.resultStatus === 'RELEASED' ? ` · ${attempt.percentage}%` : ''}</span><small>{date(attempt.submittedAt || attempt.startedAt)}</small></div>) : <p className="field-help">No quiz attempts yet.</p>}</> : <div className="empty-state"><h3>Select a student</h3><p>View account details, assigned work and quiz history here.</p></div>}</section></div></main></div>;
}
