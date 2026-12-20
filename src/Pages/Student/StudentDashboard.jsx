import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, ClipboardList, Clock3, GraduationCap, LogOut, UserRound } from 'lucide-react';
import AssignmentContent, { AssignmentAttachments } from '../../Components/AssignmentContent';
import NotificationCenter, { disconnectPush } from '../../Components/NotificationCenter';
import { api, message } from '../../quizApi';
import '../../quiz.css';

const stamp = value => value ? new Date(value).toLocaleDateString('en-NG', { dateStyle: 'medium' }) : '—';
const preview = value => String(value || '').trim().slice(0, 130);
const quizLabel = quiz => {
  const latest = quiz.attempts?.at(-1);
  if (quiz.status === 'ACTIVE' && quiz.attemptsRemaining > 0) return 'Available';
  if (latest?.resultStatus === 'RELEASED') return 'Result released';
  if (latest?.status === 'SUBMITTED') return 'Awaiting results';
  if (latest?.status === 'IN_PROGRESS') return 'Attempt in progress';
  if (quiz.status === 'SCHEDULED') return 'Upcoming';
  return quiz.status;
};
function Pagination({ page, totalPages, total, onChange }) {
  if (totalPages <= 1) return null;
  return <nav className="student-pagination" aria-label="Pagination"><span>{total} items · Page {page} of {totalPages}</span><div><button className="button button-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}><ArrowLeft size={15}/> Previous</button><button className="button button-secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next <ArrowRight size={15}/></button></div></nav>;
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const assignmentId = searchParams.get('assignment');
  const mode = location.pathname.endsWith('/quizzes') ? 'quizzes' : location.pathname.endsWith('/profile') ? 'profile' : 'assignments';
  const requestedPage = Number(searchParams.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [profile, setProfile] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [assignmentTotal, setAssignmentTotal] = useState(0);
  const [quizTotal, setQuizTotal] = useState(0);
  const [quizzes, setQuizzes] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const detailRef = useRef(null);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const dashboardRequest = api.get('/student/dashboard', { params: { page: mode === 'assignments' ? page : 1, limit: mode === 'assignments' ? 6 : 1, ...(mode === 'assignments' && assignmentId ? { assignment: assignmentId } : {}) } });
      const quizRequest = mode === 'quizzes' ? api.get('/student/quizzes', { params: { page, limit: 9 } }) : Promise.resolve(null);
      const [dashboard, quizResponse] = await Promise.all([dashboardRequest, quizRequest]);
      const data = dashboard.data;
      setProfile(data.profile);
      setDisplayName(data.profile.displayName);
      setEmail(data.profile.email || '');
      setAssignments(mode === 'assignments' && assignmentId ? (data.focusedAssignment ? [data.focusedAssignment] : []) : data.assignments);
      setAssignmentTotal(data.assignmentTotal);
      setQuizTotal(data.quizTotal);
      if (mode === 'quizzes') {
        setQuizzes(quizResponse.data.quizzes);
        setTotalPages(quizResponse.data.totalPages);
      } else if (mode === 'assignments') setTotalPages(data.totalPages);
      sessionStorage.setItem('studentName', data.profile.displayName);
    } catch (e) {
      if (e.response?.status === 401) { sessionStorage.clear(); navigate('/student/login', { replace: true }); }
      else setError(message(e));
    } finally { setLoading(false); }
  }, [navigate, mode, page, assignmentId]);
  useEffect(() => {
    if (!sessionStorage.getItem('studentToken')) navigate('/student/login', { replace: true });
    else load();
  }, [navigate, load]);
  const changePage = next => {
    setSelectedId(null);
    setSearchParams({ page: String(next) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const saveProfile = async event => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      const result = await api.patch('/student/profile', { displayName, email });
      setProfile(result.data.profile);
      sessionStorage.setItem('studentName', result.data.profile.displayName);
      setNotice('Profile saved.');
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  };
  const signOut = async () => {
    await disconnectPush('student');
    sessionStorage.clear();
    navigate('/student/login', { replace: true });
  };
  const selected = assignments.find(a => a._id === selectedId) || assignments[0];
  const selectAssignment = id => {
    setSelectedId(id);
    if (window.matchMedia('(max-width: 800px)').matches) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const pages = [
    { to: '/student/dashboard', label: 'Assignments', icon: BookOpen, count: assignmentTotal },
    { to: '/student/dashboard/quizzes', label: 'Quizzes', icon: GraduationCap, count: quizTotal },
    { to: '/student/dashboard/profile', label: 'Profile', icon: UserRound }
  ];

  return <div className="site-shell student-portal-shell">
    <header className="site-header student-portal-header"><Link className="brand" to="/"><span className="brand-mark"><BookOpen size={21}/></span><span>Assignment <strong>Hub</strong></span></Link><div className="header-actions"><NotificationCenter role="student"/><button className="text-button" onClick={signOut}><LogOut size={16}/> Sign out</button></div></header>
    <main className="student-portal">
      <section className="student-cover" aria-label="Student overview"><div className="student-cover-pattern" aria-hidden="true"/><div className="student-cover-content"><span className="student-avatar">{profile?.displayName?.trim()?.charAt(0).toUpperCase() || 'S'}</span><div><span className="eyebrow">Student workspace</span><h1>{profile?.displayName || 'Your learning space'}</h1><p>{profile ? `@${profile.username}` : 'Assignments, quizzes, and your profile in one place.'}</p></div></div></section>
      {error && <div className="notice error" role="alert">{error}</div>}
      {notice && <div className="notice success" role="status">{notice}</div>}
      <div className="student-workspace-layout">
        <aside className="student-workspace-nav"><span className="eyebrow">Workspace</span><nav aria-label="Student dashboard">{pages.map(item => <NavLink end key={item.to} to={item.to} className={({ isActive }) => `student-workspace-link${isActive ? ' active' : ''}`}><item.icon size={18}/><span>{item.label}</span>{item.count !== undefined && <small>{item.count}</small>}</NavLink>)}</nav><div className="student-nav-footnote">Member since {stamp(profile?.createdAt)}</div></aside>
        <div className="student-workspace-content">
          {loading ? <div className="empty-state">Loading {mode}…</div> : mode === 'assignments' ? <>
            <div className="student-section-heading"><div><span className="eyebrow">Your learning</span><h2>Assignments</h2><p>Choose an assignment to read its details.</p></div><span className="student-section-count">{assignmentTotal} total</span></div>
            {assignments.length ? <div className="student-assignment-layout"><div className="student-assignment-cards" aria-label="Assignments on this page">{assignments.map(a => <button key={a._id} className={`student-assignment-card${selected?._id === a._id ? ' selected' : ''}`} onClick={() => selectAssignment(a._id)} aria-pressed={selected?._id === a._id}><span className="student-assignment-meta"><span>{stamp(a.createdAt)}</span>{a.dueDate && <span>Due {stamp(a.dueDate)}</span>}</span><strong>{a.title}</strong><span className="student-assignment-excerpt">{preview(a.content) || 'Open to read this assignment.'}</span><span className="student-card-action">View assignment <ArrowRight size={15}/></span></button>)}</div><article ref={detailRef} className="student-assignment-detail" aria-live="polite"><span className="eyebrow">Assignment details</span><h3>{selected.title}</h3><div className="student-detail-meta"><span><CalendarDays size={15}/> Posted {stamp(selected.createdAt)}</span>{selected.dueDate && <span><Clock3 size={15}/> Due {stamp(selected.dueDate)}</span>}</div><AssignmentContent content={selected.content}/><AssignmentAttachments attachments={selected.attachments || []}/></article></div> : <div className="empty-state"><BookOpen size={30}/><h3>No assignments yet</h3><p>New work from your instructor will appear here.</p></div>}
            {assignmentId ? <Link className="button button-secondary" to="/student/dashboard">All assignments</Link> : <Pagination page={page} totalPages={totalPages} total={assignmentTotal} onChange={changePage}/>}
          </> : mode === 'quizzes' ? <>
            <div className="student-section-heading"><div><span className="eyebrow">Assessments</span><h2>Your quizzes</h2><p>Open a quiz for instructions, attempts, and results.</p></div><span className="student-section-count">{quizTotal} total</span></div>
            {quizzes.length ? <div className="student-quizzes-grid">{quizzes.map(q => <Link className="student-quiz-page-card" to={`/student/quizzes/${q.id}`} key={q.id}><span className="quiz-status">{quizLabel(q)}</span><h3>{q.title}</h3><p>{q.description || 'Open to see the quiz details.'}</p><div className="student-quiz-facts"><span><Clock3 size={14}/> {q.durationMinutes} min</span><span><ClipboardList size={14}/> {q.questionCount} questions</span><span>{q.attemptsRemaining} attempts left</span></div><span className="student-card-action">Open quiz <ArrowRight size={15}/></span></Link>)}</div> : <div className="empty-state"><GraduationCap size={30}/><h3>No quizzes assigned</h3><p>New assessments will appear here when your instructor assigns them.</p></div>}
            <Pagination page={page} totalPages={totalPages} total={quizTotal} onChange={changePage}/>
          </> : <><div className="student-section-heading"><div><span className="eyebrow">Your account</span><h2>Profile</h2><p>Keep your details up to date.</p></div></div><section className="student-profile-page"><div className="student-profile-heading"><span className="student-profile-icon"><UserRound size={22}/></span><div><strong>{profile?.displayName}</strong><span>@{profile?.username}</span></div></div><dl className="student-profile-facts"><div><dt>Username</dt><dd>@{profile?.username}</dd></div><div><dt>Member since</dt><dd><CalendarDays size={14}/> {stamp(profile?.createdAt)}</dd></div></dl><form className="quiz-form" onSubmit={saveProfile}><label>Display name<input value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={100} required /></label><label>Email address <span className="optional">(optional)</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button></form><p className="field-help">Ask your administrator to change your username or reset your password.</p></section></>}
        </div>
      </div>
    </main>
  </div>;
}
