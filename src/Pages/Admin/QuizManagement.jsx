import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Plus, Trash2 } from 'lucide-react';
import RichQuestionEditor from '../../Components/RichQuestionEditor';
import { api, message } from '../../quizApi';
import QuizImage from '../../Components/QuizImage';
import QuizQuestion from '../../Components/QuizQuestion';
import QuizExamHeader from '../../Components/QuizExamHeader';
import AssignmentContent from '../../Components/AssignmentContent';
import QuizAnalytics from '../../Components/QuizAnalytics';
import NotificationCenter from '../../Components/NotificationCenter';
import '../../quiz.css';
const uid = () => crypto.randomUUID();
const blank = () => ({
  title: '',
  description: '',
  subject: '',
  instructions: '',
  durationMinutes: 30,
  maxAttempts: 1,
  reminderMinutes: 60,
  assignedStudents: [],
  questions: [],
  randomizeQuestions: false,
  randomizeOptions: false,
  strictMode: true,
  availableAt: '',
  lastStartAt: '',
  closesAt: ''
});
const newQuestion = type => ({
  id: uid(),
  type,
  text: '',
  marks: 1,
  options: type === 'MCQ' ? [{
    id: uid(),
    text: ''
  }, {
    id: uid(),
    text: ''
  }] : [],
  correctOptionId: '',
  inputType: 'multiline',
  maxCharacters: 5000,
  expectedAnswer: '',
  rubric: '',
  explanation: '',
  codeSnippet: '',
  codeLanguage: '',
  placeholder: '',
  imageAlt: ''
});
const numberOrBlank = event => event.target.value === '' ? '' : Number(event.target.value);
const deliveryModes = [
  { id: 'draft', title: 'Save as draft', description: 'Keep editing. Students cannot see it yet.' },
  { id: 'immediate', title: 'Publish now', description: 'Students can start as soon as you publish.' },
  { id: 'scheduled', title: 'Schedule', description: 'Make the quiz available at a future time.' },
  { id: 'manual', title: 'Start manually', description: 'Publish it now, then choose when to open it.' }
];
const fmt = date => date ? new Date(date).toLocaleString('en-NG', {
  timeZone: 'Africa/Lagos',
  dateStyle: 'medium',
  timeStyle: 'short'
}) : '—';
export default function QuizManagement() {
  const {
    quizId
  } = useParams();
  const navigate = useNavigate();
  const [list, setList] = useState([]),
    [total, setTotal] = useState(0),
    [summary, setSummary] = useState(null),
    [page, setPage] = useState(1),
    [search, setSearch] = useState(''),
    [status, setStatus] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [quiz, setQuiz] = useState(null),
    [form, setForm] = useState(blank()),
    [students, setStudents] = useState([]),
    [attempts, setAttempts] = useState([]),
    [selected, setSelected] = useState(null),
    [events, setEvents] = useState([]),
    [analytics, setAnalytics] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [mode, setMode] = useState('draft');
  const [studentSearch, setStudentSearch] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [dirty, setDirty] = useState(false);
  const [studentFilter, setStudentFilter] = useState(''),
    [createdFrom, setCreatedFrom] = useState(''),
    [scheduledFrom, setScheduledFrom] = useState('');
  const detail = quizId && quizId !== 'new';
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    api.get('/auth/admin/students').then(r => setStudents(r.data.students)).catch(e => setError(message(e)));
  }, []);
  const load = useCallback(async () => {
    try {
      if (detail) {
        const [q, a, x] = await Promise.all([api.get(`/admin/quizzes/${quizId}`), api.get(`/admin/quizzes/${quizId}/attempts`), api.get(`/admin/quizzes/${quizId}/analytics`)]);
        setQuiz(q.data.quiz);
        setForm(q.data.quiz);
        setTagsText((q.data.quiz.tags || []).join(', '));
        setDirty(false);
        setAttempts(a.data.attempts);
        setAnalytics(x.data.analytics);
        setLastUpdated(new Date());
      } else if (quizId === 'new') {
        setQuiz(null);
        setForm(blank());
        setTagsText('');
        setDirty(false);
      } else {
        const [r, s] = await Promise.all([api.get('/admin/quizzes', {
          params: {
            page,
            search: debouncedSearch,
            status: status || undefined,
            student: studentFilter || undefined,
            createdFrom: createdFrom || undefined,
            scheduledFrom: scheduledFrom || undefined
          }
        }), api.get('/admin/quizzes/summary')]);
        setList(r.data.quizzes);
        setTotal(r.data.total);
        setSummary(s.data.summary);
      }
    } catch (e) {
      setError(message(e));
    }
  }, [quizId, detail, page, debouncedSearch, status, studentFilter, createdFrom, scheduledFrom]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (detail && quiz?.status === 'ACTIVE') {
      const timer = setInterval(load, 20000);
      return () => clearInterval(timer);
    }
  }, [detail, quiz?.status, load]);
  useEffect(() => {
    if (!dirty) return;
    const warn = event => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const run = async fn => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
      await load();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };
  const update = (key, value) => {
    setDirty(true);
    setForm(f => ({
      ...f,
      [key]: value
    }));
  };
  const question = (index, changes) => {
    setDirty(true);
    setForm(f => ({
      ...f,
      questions: f.questions.map((q, i) => i === index ? {
        ...q,
        ...changes
      } : q)
    }));
  };
  const dateInput = v => v ? new Date(new Date(v).getTime() + 60 * 60 * 1000).toISOString().slice(0, 16) : '';
  const lagosISO = v => v ? new Date(`${v}:00+01:00`).toISOString() : '';
  const submitQuiz = async choice => {
    setBusy(true);
    setError('');
    setNotice('');
    let createdId = null;
    try {
      const payload = {
        ...form,
        availableAt: choice === 'immediate' || choice === 'manual' ? null : form.availableAt || null,
        lastStartAt: choice === 'manual' ? null : form.lastStartAt || null,
        closesAt: choice === 'manual' ? null : form.closesAt || null,
        reminderMinutes: choice === 'immediate' || choice === 'manual' ? 0 : form.reminderMinutes,
        assignedStudents: form.assignedStudents.map(s => typeof s === 'string' ? s : s._id)
      };
      if (!payload.title?.trim()) throw Error('Add a quiz title.');
      if (!Number.isInteger(payload.durationMinutes) || payload.durationMinutes < 1 || payload.durationMinutes > 480) throw Error('Set a duration from 1 to 480 minutes.');
      if (!Number.isInteger(payload.maxAttempts) || payload.maxAttempts < 1 || payload.maxAttempts > 20) throw Error('Set maximum attempts from 1 to 20.');
      if (payload.passingPercentage !== null && payload.passingPercentage !== undefined && (typeof payload.passingPercentage !== 'number' || payload.passingPercentage < 0 || payload.passingPercentage > 100)) throw Error('Passing percentage must be from 0 to 100.');
      if (choice !== 'draft') {
        if (!payload.assignedStudents.length) throw Error('Assign at least one student before publishing.');
        if (!payload.questions.length) throw Error('Add at least one question before publishing.');
        payload.questions.forEach((question, index) => {
          const label = `Question ${index + 1}`;
          if (!question.text?.trim() || typeof question.marks !== 'number' || question.marks <= 0) throw Error(`${label} needs text and positive marks.`);
          if (question.imageId && !question.imageAlt?.trim()) throw Error(`${label} needs an image description.`);
          if (question.type === 'MCQ' && (question.options.length < 2 || question.options.some(option => !option.text?.trim()) || !question.options.some(option => option.id === question.correctOptionId))) throw Error(`${label} needs complete options and a correct answer.`);
          if (question.type === 'WRITTEN' && (!Number.isInteger(question.maxCharacters) || question.maxCharacters < 1 || question.maxCharacters > 20000)) throw Error(`${label} needs a maximum character count from 1 to 20,000.`);
        });
        if (choice === 'scheduled' && (!payload.availableAt || new Date(payload.availableAt) <= new Date())) throw Error('Choose a future availability time.');
        if (choice === 'scheduled' && (!Number.isInteger(payload.reminderMinutes) || payload.reminderMinutes < 0 || payload.reminderMinutes > 10080)) throw Error('Set a reminder from 0 to 10,080 minutes.');
        if (payload.lastStartAt && ((payload.availableAt && new Date(payload.lastStartAt) < new Date(payload.availableAt)) || (choice === 'immediate' && new Date(payload.lastStartAt) <= new Date()))) throw Error('Last start must be after the quiz becomes available.');
        if (payload.closesAt && (new Date(payload.closesAt) <= new Date() || (payload.availableAt && new Date(payload.closesAt) <= new Date(payload.availableAt)))) throw Error('Closing time must be after availability and in the future.');
        if (payload.lastStartAt && payload.closesAt && new Date(payload.lastStartAt) > new Date(payload.closesAt)) throw Error('Last start cannot be after closing time.');
      }
      const response = detail ? await api.patch(`/admin/quizzes/${quizId}`, payload) : await api.post('/admin/quizzes', payload);
      const target = response.data.quiz._id;
      if (!detail) createdId = target;
      setDirty(false);
      if (choice !== 'draft') await api.post(`/admin/quizzes/${target}/publish`, { mode: choice });
      setNotice(choice === 'draft' ? 'Draft saved.' : choice === 'scheduled' ? 'Quiz scheduled.' : choice === 'manual' ? 'Quiz saved. Start it when you are ready.' : 'Quiz published and available now.');
      if (!detail) navigate(`/admin/quizzes/${target}`, { replace: true });
      else await load();
    } catch (error) {
      if (createdId) navigate(`/admin/quizzes/${createdId}`, { replace: true });
      setError(createdId ? `The quiz was saved as a draft. ${message(error)}` : message(error));
    } finally { setBusy(false); }
  };
  const action = (name, body = {}) => run(async () => {
    if (['close', 'cancel', 'archive', 'delete', 'release-results'].includes(name) && !window.confirm(`Confirm ${name.replace('-', ' ')}?`)) return;
    if (name === 'delete') {
      await api.delete(`/admin/quizzes/${quizId}`);
      navigate('/admin/quizzes');
      return;
    }
    const r = await api.post(`/admin/quizzes/${quizId}/${name}`, body);
    if (name === 'duplicate') {
      navigate(`/admin/quizzes/${r.data.quiz._id}`);
      return;
    }
    setNotice('Quiz updated');
  });
  const openAttempt = async a => {
    setSelected(a);
    try {
      const [full, log] = await Promise.all([api.get(`/admin/quizzes/attempts/${a._id}`), api.get(`/admin/quizzes/attempts/${a._id}/activity`)]);
      setSelected(full.data.attempt);
      setEvents(log.data.events);
    } catch (e) {
      setError(message(e));
    }
  };
  const attemptAction = (a, name, body = {}) => run(async () => {
    await api.post(`/admin/quizzes/attempts/${a._id}/${name}`, body);
    await openAttempt(a);
  });
  const gradeAnswer = (q, marks, feedback) => run(async () => {
    await api.patch(`/admin/quizzes/attempts/${selected._id}/grade`, {
      questionId: q.id,
      awardedMarks: Number(marks),
      feedback,
      reason: selected.resultStatus === 'RELEASED' ? window.prompt('Correction reason') || '' : 'Initial grading'
    });
    await openAttempt(selected);
  });
  const saveImage = async (questionId, file, remove = false) => {
    setBusy(true);
    setError('');
    try {
      if (!remove && (!file || !['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)) throw Error('Choose a PNG, JPEG, GIF or WebP image up to 5 MB.');
      const question = form.questions.find(q => q.id === questionId);
      if (!remove && !question?.imageAlt?.trim()) throw Error('Add image alternative text before uploading.');
      const payload = {
        ...form,
        assignedStudents: form.assignedStudents.map(s => typeof s === 'string' ? s : s._id),
        availableAt: form.availableAt || null,
        lastStartAt: form.lastStartAt || null,
        closesAt: form.closesAt || null
      };
      let target = quizId;
      if (!detail) {
        const created = await api.post('/admin/quizzes', payload);
        target = created.data.quiz._id;
      } else await api.patch(`/admin/quizzes/${quizId}`, payload);
      if (remove) await api.delete(`/admin/quizzes/${target}/questions/${questionId}/image`);else {
        const data = new FormData();
        data.append('images', file);
        data.append('alt', question.imageAlt.trim());
        await api.post(`/admin/quizzes/${target}/questions/${questionId}/image`, data);
      }
      setDirty(false);
      if (!detail) navigate(`/admin/quizzes/${target}`);else await load();
      setNotice(remove ? 'Question image removed' : 'Question image uploaded');
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  };
  const confirmLeave = event => {
    if (dirty && !window.confirm('Leave without saving quiz changes?')) event.preventDefault();
  };
  return <div className="site-shell"><header className="site-header"><Link className="brand" to="/" onClick={confirmLeave}><span className="brand-mark"><BookOpen size={21} /></span>Assignment <strong>Hub</strong></Link><div className="header-actions"><NotificationCenter role="admin" /><Link className="text-button" to="/admin" onClick={confirmLeave}>Assignments</Link><Link className="text-button" to="/admin/students" onClick={confirmLeave}>Students</Link><Link className="text-button" to="/admin/quizzes" onClick={confirmLeave}>Quizzes</Link></div></header><main className="dashboard-main quiz-page">
    <Link className="back-link" to={detail ? '/admin/quizzes' : '/admin'} onClick={confirmLeave}><ArrowLeft size={16} /> Back</Link>
    <section className="page-intro"><div><span className="eyebrow">Instructor workspace / Assessments</span><h1>{detail ? quiz?.title : quizId === 'new' ? 'Create a quiz' : 'Quiz management'}</h1><p>Prepare, deliver and review structured assessments.</p></div>{!quizId && <Link className="button button-primary" to="/admin/quizzes/new"><Plus size={18} /> New quiz</Link>}</section>
    {error && <div className="notice error" role="alert">{error}</div>}{notice && <div className="notice success" role="status">{notice}</div>}
    {!quizId && <><div className="quiz-metrics">{[['Total', summary?.total], ['Draft', summary?.draft], ['Scheduled', summary?.scheduled], ['Active', summary?.active], ['Completed', summary?.completed], ['Awaiting grading', summary?.grading], ['Awaiting release', summary?.releasing]].map(([label, value]) => <div key={label}><strong>{value ?? '—'}</strong><span>{label}</span></div>)}</div><div className="filter-bar"><label className="search-field"><input aria-label="Search quizzes" placeholder="Search quizzes" value={search} onChange={e => {
              setSearch(e.target.value);
              setPage(1);
            }} /></label><select aria-label="Filter status" value={status} onChange={e => {
            setStatus(e.target.value);
            setPage(1);
          }}><option value="">All statuses</option>{['DRAFT', 'SCHEDULED', 'AWAITING_MANUAL_START', 'ACTIVE', 'CLOSED', 'CANCELLED', 'ARCHIVED'].map(s => <option key={s}>{s}</option>)}</select><select aria-label="Filter by student" value={studentFilter} onChange={e => {
            setStudentFilter(e.target.value);
            setPage(1);
          }}><option value="">All students</option>{students.map(s => <option key={s._id} value={s._id}>{s.displayName}</option>)}</select><label className="date-filter">Created after<input type="date" value={createdFrom} onChange={e => {
              setCreatedFrom(e.target.value);
              setPage(1);
            }} /></label><label className="date-filter">Scheduled after<input type="date" value={scheduledFrom} onChange={e => {
              setScheduledFrom(e.target.value);
              setPage(1);
            }} /></label></div>{list.length ? <div className="quiz-grid">{list.map(q => <Link className="quiz-card" to={`/admin/quizzes/${q._id}`} key={q._id}><span className="quiz-status">{q.status}</span><h2>{q.title}</h2><p>{q.description || 'No description'}</p><div className="quiz-meta"><span>{q.assignedStudents?.length || 0} students</span><span>{q.questionCount || 0} questions</span><span>{q.durationMinutes} min</span><span>{fmt(q.availableAt)}</span></div></Link>)}</div> : <div className="empty-state"><h3>No quizzes found</h3><p>Create your first quiz or adjust the filters.</p></div>}<div className="quiz-actions"><button className="button button-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button><span>Page {page} of {Math.max(1, Math.ceil(total / 20))}</span><button className="button button-secondary" disabled={page * 20 >= total} onClick={() => setPage(p => p + 1)}>Next</button></div></>}
    {quizId && (!detail || quiz) && <><div className="quiz-actions"><span className="quiz-status">{quiz?.status || 'DRAFT'}</span>{detail && quiz.status === 'DRAFT' && <><button className="button button-secondary" onClick={() => action('duplicate')}>Duplicate</button><button className="button button-plain danger" onClick={() => action('delete')}>Delete draft</button></>}{detail && quiz.status === 'SCHEDULED' && <button className="button button-secondary" onClick={() => {
            const availableAt = window.prompt('New availability (ISO date and time)', new Date(quiz.availableAt).toISOString());
            const closesAt = window.prompt('New closing time (ISO date and time, optional)', quiz.closesAt ? new Date(quiz.closesAt).toISOString() : '');
            if (availableAt) action('reschedule', {
              availableAt,
              closesAt: closesAt || null
            });
          }}>Reschedule</button>}{detail && quiz.status === 'AWAITING_MANUAL_START' && <button className="button button-primary" onClick={() => action('start')}>Start now</button>}{detail && ['ACTIVE', 'SCHEDULED'].includes(quiz.status) && <><button className="button button-secondary" onClick={() => action('close')}>Close</button><button className="button button-plain danger" onClick={() => action('cancel')}>Cancel</button></>}{detail && ['CLOSED', 'CANCELLED'].includes(quiz.status) && <button className="button button-secondary" onClick={() => action('archive')}>Archive</button>}</div>
      {(!detail || quiz.status === 'DRAFT') && <section className="editor-panel"><div className="panel-heading"><div><span className="eyebrow">Quiz studio</span><h2>Build the assessment</h2></div></div><section className="quiz-delivery" aria-labelledby="delivery-title"><div className="quiz-delivery-heading"><div><span className="eyebrow">Delivery</span><h3 id="delivery-title">How should this quiz go live?</h3></div><p>Choose an option now. You can still save a draft while preparing.</p></div><div className="quiz-delivery-grid">{deliveryModes.map(option => <label key={option.id} className={`quiz-delivery-option ${mode === option.id ? 'selected' : ''}`}><input type="radio" name="quiz-delivery" value={option.id} checked={mode === option.id} onChange={() => setMode(option.id)} /><span className="quiz-delivery-radio" aria-hidden="true" /><strong>{option.title}</strong><small>{option.description}</small></label>)}</div><p className="field-help">Publishing assigns the quiz to students. Results are released separately after grading.</p></section><div className="quiz-form"><div className="form-row"><label>Title<input value={form.title || ''} onChange={e => update('title', e.target.value)} required /></label><label>Subject<input value={form.subject || ''} onChange={e => update('subject', e.target.value)} /></label></div><label>Description<textarea value={form.description || ''} onChange={e => update('description', e.target.value)} /></label><label>Tags (comma separated)<input value={tagsText} onChange={e => {
                setTagsText(e.target.value);
                update('tags', e.target.value.split(',').map(tag => tag.trim()).filter(Boolean));
              }} /></label><label>Instructions<textarea value={form.instructions || ''} onChange={e => update('instructions', e.target.value)} /></label><div className="form-row"><label>Duration (minutes)<input type="number" min="1" max="480" value={form.durationMinutes} onChange={e => update('durationMinutes', numberOrBlank(e))} /></label><label>Maximum attempts<input type="number" min="1" max="20" value={form.maxAttempts} onChange={e => update('maxAttempts', numberOrBlank(e))} /></label><label>Passing percentage<input type="number" min="0" max="100" value={form.passingPercentage ?? ''} onChange={e => update('passingPercentage', e.target.value === '' ? null : numberOrBlank(e))} /></label></div><div className="quiz-checks"><label><input type="checkbox" checked={!!form.randomizeQuestions} onChange={e => update('randomizeQuestions', e.target.checked)} /> Randomize questions</label><label><input type="checkbox" checked={!!form.randomizeOptions} onChange={e => update('randomizeOptions', e.target.checked)} /> Randomize options</label><label><input type="checkbox" checked={!!form.strictMode} onChange={e => update('strictMode', e.target.checked)} /> Strict fullscreen mode</label></div><h3>Assign students</h3><p className="field-help">Assignment is a snapshot of selected active students at publication.</p><div className="quiz-actions"><input type="search" aria-label="Search students" placeholder="Search students" value={studentSearch} onChange={e => setStudentSearch(e.target.value)} /><button className="button button-secondary" onClick={() => update('assignedStudents', students.map(s => s._id))}>Select all current students</button></div><div className="student-picker">{students.filter(s => `${s.displayName} ${s.username}`.toLowerCase().includes(studentSearch.toLowerCase())).map(s => <label key={s._id}><input type="checkbox" checked={form.assignedStudents?.some(x => String(x._id || x) === s._id)} onChange={e => update('assignedStudents', e.target.checked ? [...(form.assignedStudents || []), s._id] : form.assignedStudents.filter(x => String(x._id || x) !== s._id))} />{s.displayName}</label>)}</div>{!students.length && <p>No students yet. Add students below.</p>}<StudentCreator onCreated={async () => {
              const r = await api.get('/auth/admin/students');
              setStudents(r.data.students);
            }} />{(mode === 'scheduled' || mode === 'immediate') && <section className="quiz-timing"><h3>{mode === 'scheduled' ? 'Set the schedule' : 'Optional time limits'}</h3><p className="field-help">{mode === 'scheduled' ? 'The quiz opens automatically at the availability time.' : 'The quiz opens immediately after publishing.'}</p>{mode === 'scheduled' && <label>Available at <span className="required-note">required</span><input type="datetime-local" value={dateInput(form.availableAt)} onChange={e => update('availableAt', lagosISO(e.target.value))} /><small>Students can begin at this time.</small></label>}<div className="form-row"><label>Last start time <span className="optional">(optional)</span><input type="datetime-local" value={dateInput(form.lastStartAt)} onChange={e => update('lastStartAt', lagosISO(e.target.value))} /><small>After this time, students cannot start a new attempt. An attempt already in progress can continue.</small></label><label>Closes at <span className="optional">(optional)</span><input type="datetime-local" value={dateInput(form.closesAt)} onChange={e => update('closesAt', lagosISO(e.target.value))} /><small>The quiz closes at this time; active attempts are submitted.</small></label></div>{mode === 'scheduled' && <label>Upcoming reminder (minutes before opening)<input type="number" min="0" max="10080" value={form.reminderMinutes ?? 60} onChange={e => update('reminderMinutes', numberOrBlank(e))} /><small>Set to 0 to disable the reminder.</small></label>}</section>}{mode === 'manual' && <p className="quiz-mode-note">The quiz is assigned now, but students cannot start until you press <strong>Start now</strong> on its management page.</p>}<h3>Questions</h3><p className="field-help">{form.questions?.length || 0} questions · {(form.questions || []).filter(q => q.type === 'MCQ').length} objective · {(form.questions || []).filter(q => q.type === 'WRITTEN').length} written · {(form.questions || []).reduce((n, q) => n + Number(q.marks || 0), 0)} marks · {form.questions?.length ? (form.durationMinutes / form.questions.length).toFixed(1) : '—'} min per question</p>{(form.questions || []).map((q, i) => <QuestionEditor key={q.id} q={q} index={i} change={c => question(i, c)} move={delta => setForm(f => {
              const questions = [...f.questions];
              [questions[i], questions[i + delta]] = [questions[i + delta], questions[i]];
              return {
                ...f,
                questions
              };
            })} remove={() => update('questions', form.questions.filter(x => x.id !== q.id))} duplicate={() => update('questions', [...form.questions.slice(0, i + 1), {
              ...q,
              id: uid(),
              options: q.options.map(o => ({
                ...o,
                id: uid()
              })),
              correctOptionId: ''
            }, ...form.questions.slice(i + 1)])} count={form.questions.length} onImage={(file, remove) => saveImage(q.id, file, remove)} />)}<div className="quiz-actions"><button className="button button-secondary" onClick={() => update('questions', [...(form.questions || []), newQuestion('MCQ')])}>+ Multiple choice</button><button className="button button-secondary" onClick={() => update('questions', [...(form.questions || []), newQuestion('WRITTEN')])}>+ Written answer</button></div><QuizPreview quiz={form} /><div className="quiz-submit-panel"><div><span className="eyebrow">Final step</span><h3>{mode === 'draft' ? 'Save your progress' : mode === 'scheduled' ? 'Schedule this quiz' : mode === 'manual' ? 'Prepare for a manual start' : 'Make this quiz available now'}</h3><p>{mode === 'draft' ? 'Your quiz stays private until you choose a publishing option.' : mode === 'scheduled' ? 'Students will be notified and can begin at the availability time.' : mode === 'manual' ? 'Students will see the assignment but cannot begin until you start it.' : 'Students can begin as soon as publishing finishes.'}</p></div><div className="quiz-actions">{mode !== 'draft' && <button className="button button-secondary" disabled={busy} onClick={() => submitQuiz('draft')}>Save draft instead</button>}<button className="button button-primary" disabled={busy} onClick={() => submitQuiz(mode)}>{busy ? 'Working…' : mode === 'draft' ? 'Save draft' : mode === 'scheduled' ? 'Schedule quiz' : mode === 'manual' ? 'Publish for manual start' : 'Publish now'}</button></div></div></div></section>}
      {detail && quiz.status !== 'DRAFT' && <><QuizPreview quiz={quiz} /><section className="quiz-panel"><div className="section-topline"><h2>Performance</h2><a className="button button-secondary" href={`${api.defaults.baseURL}/admin/quizzes/${quizId}/export`} onClick={async e => {
                e.preventDefault();
                const r = await api.get(`/admin/quizzes/${quizId}/export`, {
                  responseType: 'blob'
                });
                const url = URL.createObjectURL(r.data);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'quiz-results.csv';
                a.click();
                URL.revokeObjectURL(url);
              }}>Export CSV</a></div><div className="quiz-metrics">{[['Assigned', analytics?.assigned], ['Submitted', analytics?.submitted], ['Graded', analytics?.graded], ['Released', analytics?.released], ['Average', analytics?.average?.toFixed(1) ?? '—']].map(([label, value]) => <div key={label}><strong>{value ?? '—'}</strong><span>{label}</span></div>)}</div><button className="button button-secondary" onClick={() => action('release-results')}>Release all graded results</button></section><QuizAnalytics data={analytics} /><section className="quiz-panel"><div className="section-topline"><div><h2>Submissions and monitoring</h2><span className="muted-small">Updated {fmt(lastUpdated)}</span></div><button className="button button-secondary" onClick={load}>Refresh</button></div><div className="quiz-metrics"><div><strong>{Math.max(0, (analytics?.assigned || 0) - new Set(attempts.map(a => a.student?._id)).size)}</strong><span>Not started</span></div><div><strong>{attempts.filter(a => a.status === 'IN_PROGRESS').length}</strong><span>Taking quiz</span></div><div><strong>{attempts.filter(a => a.status === 'SUBMITTED').length}</strong><span>Submitted</span></div><div><strong>{attempts.filter(a => a.recovery?.status === 'UNDER_REVIEW').length}</strong><span>Recovery review</span></div></div>{attempts.length ? attempts.map(a => <button key={a._id} className="attempt-row" onClick={() => openAttempt(a)}><strong>{a.student?.displayName || 'Student'}</strong><span>{a.status}</span><span>{a.gradingStatus}</span><span>{a.resultStatus}</span><span>{a.answeredCount || 0}/{quiz.questionCount} answered</span><span>{a.status === 'IN_PROGRESS' ? `${Math.max(0, Math.ceil((new Date(a.effectiveDeadlineAt).getTime() - Date.now()) / 60000))} min left` : '—'}</span><span>Synced {fmt(a.lastSyncAt)}</span><span>{a.status === 'IN_PROGRESS' ? a.lastHeartbeatAt && Date.now() - new Date(a.lastHeartbeatAt).getTime() < 45000 ? 'Connected' : 'No recent heartbeat' : '—'}</span><span>{fmt(a.startedAt)}</span></button>) : <div className="empty-state">No attempts yet.</div>}</section>{selected && <AttemptDetail attempt={selected} events={events} onClose={() => setSelected(null)} onGrade={gradeAnswer} onAction={attemptAction} />}</>}
    </>}
  </main></div>;
}
function StudentCreator({
  onCreated
}) {
  const [name, setName] = useState(''),
    [username, setUsername] = useState(''),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [error, setError] = useState('');
  return <details className="student-create"><summary>Add student account</summary><div className="form-row"><label>Display name<input value={name} onChange={e => setName(e.target.value)} /></label><label>Username<input value={username} onChange={e => setUsername(e.target.value)} /></label><label>Email (optional)<input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label><label>Temporary password<input type="password" minLength={3} required value={password} onChange={e => setPassword(e.target.value)} /></label></div><button className="button button-secondary" onClick={async () => {
      if (password.length < 3) { setError("Password must have at least 3 characters"); return; }
      try {
        await api.post('/auth/admin/students', {
          displayName: name,
          username,
          email,
          password
        });
        setName('');
        setUsername('');
        setEmail('');
        setPassword('');
        setError('');
        onCreated();
      } catch (e) {
        setError(message(e));
      }
        }}>Create student</button>{error && <p role="alert">{error}</p>}<p className="field-help"><Link to="/admin/students">Open student directory to view account details.</Link></p></details>;
}
function QuizPreview({
  quiz
}) {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const questions = quiz.questions || [];
  const index = Math.min(current, Math.max(0, questions.length - 1));
  const q = questions[index];
  const answered = questions.filter(item => answers[item.id]).length;
  return <details className="quiz-panel quiz-exam-preview"><summary>Preview student quiz view</summary><p className="field-help">This preview uses the same question layout students see during an attempt. Answers here are only for preview.</p><div className="exam-shell"><QuizExamHeader title={quiz.title} index={index} total={questions.length} remaining={(quiz.durationMinutes || 0) * 60} saveState="Preview mode" preview />{q ? <main className="exam-layout"><section className="exam-content"><QuizQuestion question={q} index={index} answer={answers[q.id]} onAnswer={value => setAnswers(currentAnswers => ({ ...currentAnswers, [q.id]: value }))} /><div className="exam-controls"><button className="button button-plain" onClick={() => setAnswers(currentAnswers => ({ ...currentAnswers, [q.id]: '' }))}>Clear answer</button><div className="exam-spacer"/><button className="button button-secondary" disabled={index === 0} onClick={() => setCurrent(index - 1)}>Previous</button><button className="button button-primary" disabled={index >= questions.length - 1} onClick={() => setCurrent(index + 1)}>Next</button><button className="button button-plain" disabled>Submit</button></div></section><aside className="exam-navigator"><h2>Questions</h2><p>{answered} of {questions.length} answered</p><div className="question-dots">{questions.map((item, position) => <button key={item.id} className={`${position === index ? 'current ' : ''}${answers[item.id] ? 'answered' : ''}`} onClick={() => setCurrent(position)} aria-label={`Preview question ${position + 1}`}>{position + 1}</button>)}</div><button className="button button-primary button-wide" disabled>Submit quiz</button></aside></main> : <div className="empty-state"><h3>Add a question to preview the student view</h3></div>}</div></details>;
}
function QuestionEditor({
  q,
  index,
  change,
  move,
  remove,
  duplicate,
  count,
  onImage
}) {
  return <details className="question-editor" open><summary>Question {index + 1} · {q.type} · {q.marks} marks</summary><div className="quiz-actions"><button className="button button-plain" disabled={index === 0} onClick={() => move(-1)}>Move up</button><button className="button button-plain" disabled={index === count - 1} onClick={() => move(1)}>Move down</button><button className="button button-plain" onClick={duplicate}>Duplicate</button><button className="button button-plain danger" onClick={remove}><Trash2 size={15} /> Remove</button></div><div className="quiz-form"><label>Question type<select value={q.type} onChange={e => change({
          ...newQuestion(e.target.value),
          id: q.id,
          text: q.text,
          marks: q.marks,
          imageId: q.imageId,
          imageAlt: q.imageAlt
        })}><option value="MCQ">Multiple choice</option><option value="WRITTEN">Written answer</option></select></label><div className="quiz-question-editor"><label className="field-label" htmlFor={`question-text-${q.id}`}>Question text</label><p className="field-help">Use the visual toolbar to format text and insert tables, or switch to Markdown.</p><RichQuestionEditor id={`question-text-${q.id}`} value={q.text || ''} onChange={value => change({ text: value })} /></div><label>Image description for accessibility<input value={q.imageAlt || ''} maxLength={300} onChange={e => change({ imageAlt: e.target.value })} /></label><div className="quiz-actions"><label className="button button-secondary upload-button">Upload question image<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={e => { const file=e.target.files?.[0]; if(file) onImage(file, false); e.target.value=''; }} /></label>{q.imageId && <button type="button" className="button button-plain danger" onClick={() => onImage(null, true)}>Remove image</button>}</div><QuizImage imageId={q.imageId} alt={q.imageAlt} /><label>Code snippet (optional)<textarea className="code-answer" value={q.codeSnippet || ''} onChange={e => change({
          codeSnippet: e.target.value
        })} /></label><label>Marks<input type="number" min="0.01" step="0.01" value={q.marks} onChange={e => change({
          marks: numberOrBlank(e)
        })} /></label>{q.type === 'MCQ' ? <><p className="field-help">Select the correct option.</p>{q.options.map((o, j) => <div className="option-row" key={o.id}><input type="radio" name={`correct-${q.id}`} checked={q.correctOptionId === o.id} onChange={() => change({
            correctOptionId: o.id
          })} aria-label={`Option ${j + 1} is correct`} /><input aria-label={`Option ${j + 1}`} value={o.text} onChange={e => change({
            options: q.options.map(x => x.id === o.id ? {
              ...x,
              text: e.target.value
            } : x)
          })} /><button type="button" className="icon-button" disabled={j === 0} onClick={() => {
            const options = [...q.options];
            [options[j - 1], options[j]] = [options[j], options[j - 1]];
            change({
              options
            });
          }} aria-label="Move option up">↑</button><button type="button" className="icon-button" disabled={j === q.options.length - 1} onClick={() => {
            const options = [...q.options];
            [options[j + 1], options[j]] = [options[j], options[j + 1]];
            change({
              options
            });
          }} aria-label="Move option down">↓</button><button type="button" className="icon-button" disabled={q.options.length <= 2} onClick={() => change({
            options: q.options.filter(x => x.id !== o.id),
            correctOptionId: q.correctOptionId === o.id ? '' : q.correctOptionId
          })} aria-label="Remove option">×</button></div>)}<button className="button button-secondary" disabled={q.options.length >= 8} onClick={() => change({
          options: [...q.options, {
            id: uid(),
            text: ''
          }]
        })}>Add option</button></> : <><label>Input type<select value={q.inputType} onChange={e => change({
            inputType: e.target.value
          })}><option value="single">Single line</option><option value="multiline">Multiline</option></select></label><label>Maximum characters<input type="number" min="1" max="20000" value={q.maxCharacters} onChange={e => change({
            maxCharacters: numberOrBlank(e)
          })} /></label><label>Code language (optional)<input value={q.codeLanguage || ''} onChange={e => change({
            codeLanguage: e.target.value
          })} /></label><label>Placeholder (optional)<input value={q.placeholder || ''} onChange={e => change({
            placeholder: e.target.value
          })} /></label><label>Expected answer<textarea value={q.expectedAnswer || ''} onChange={e => change({
            expectedAnswer: e.target.value
          })} /></label><label>Rubric<textarea value={q.rubric || ''} onChange={e => change({
            rubric: e.target.value
          })} /></label></>}<label>Explanation<textarea value={q.explanation || ''} onChange={e => change({
          explanation: e.target.value
        })} /></label></div></details>;
}
function AttemptDetail({
  attempt: a,
  events,
  onClose,
  onGrade,
  onAction
}) {
  const [marks, setMarks] = useState({}),
    [feedback, setFeedback] = useState({});
  if (!a.questions) return null;
  return <section className="quiz-panel attempt-detail"><div className="section-topline"><h2>Attempt review</h2><button className="button button-plain" onClick={onClose}>Close</button></div><p>{a.status} · {a.submissionReason || 'In progress'} · {a.gradingStatus} · {a.resultStatus}</p><p>Score: {a.score ?? '—'} · Deadline: {fmt(a.effectiveDeadlineAt)}</p><div className="quiz-actions">{a.status === 'IN_PROGRESS' && <><button className="button button-secondary" onClick={() => {
          const reason = window.prompt('Reason for force submission');
          if (reason) onAction(a, 'force-submit', {
            reason
          });
        }}>Force submit</button><button className="button button-secondary" onClick={() => {
          const minutes = Number(window.prompt('Extra minutes'));
          const reason = window.prompt('Reason');
          if (minutes && reason) onAction(a, 'extend-time', {
            minutes,
            reason
          });
        }}>Extend time</button></>}<button className="button button-secondary" onClick={() => {
        const reason = window.prompt('Retake reason');
        const availableFrom = window.prompt('Retake starts (ISO date and time)', new Date().toISOString());
        const availableUntil = window.prompt('Retake closes (ISO date and time)', new Date(Date.now() + 86400000).toISOString());
        if (reason && availableFrom && availableUntil) onAction(a, 'authorize-retake', {
          reason,
          availableFrom,
          availableUntil
        });
      }}>Authorize retake</button>{a.status !== 'VOIDED' && <button className="button button-plain danger" onClick={() => {
        const reason = window.prompt('Reason to void this attempt');
        if (reason && window.confirm('Void this attempt and hide its result?')) onAction(a, 'void', {
          reason
        });
      }}>Void attempt</button>}{a.status === 'SUBMITTED' && a.gradingStatus === 'GRADED' && a.resultStatus !== 'RELEASED' && <button className="button button-primary" onClick={() => onAction(a, 'release-result')}>Release result</button>}{a.recovery?.status === 'UNDER_REVIEW' && <><button className="button button-secondary" onClick={() => onAction(a, 'resolve-recovery', {
          accept: true,
          reason: window.prompt('Reason')
        })}>Accept recovery</button><button className="button button-plain" onClick={() => onAction(a, 'resolve-recovery', {
          accept: false,
          reason: window.prompt('Reason')
        })}>Reject recovery</button></>}</div>{a.questions.map(q => {
      const answer = a.answers?.[q.id];
      return <article className="review-question" key={q.id}><div className="quiz-review-markdown"><AssignmentContent content={q.text} /></div><QuizImage imageId={q.imageId} alt={q.imageAlt} /><p>Student answer: <span className="preserve">{q.type === 'MCQ' ? (q.options || []).find(option => option.id === answer?.value)?.text || 'Unanswered' : answer?.value || 'Unanswered'}</span></p>{q.type === 'MCQ' ? <p>Correct: {q.options.find(o => o.id === q.correctOptionId)?.text} · {answer?.awardedMarks ?? 0}/{q.marks}</p> : <><p>Expected: <span className="preserve">{q.expectedAnswer}</span></p><p>Rubric: {q.rubric}</p><div className="quiz-actions"><input type="number" aria-label={`Marks for ${q.text}`} min="0" max={q.marks} step="0.01" value={marks[q.id] ?? answer?.awardedMarks ?? ''} onChange={e => setMarks({
              ...marks,
              [q.id]: e.target.value
            })} /><input aria-label="Feedback" placeholder="Feedback" value={feedback[q.id] ?? answer?.feedback ?? ''} onChange={e => setFeedback({
              ...feedback,
              [q.id]: e.target.value
            })} /><button className="button button-secondary" onClick={() => onGrade(q, marks[q.id] ?? answer?.awardedMarks, feedback[q.id] ?? answer?.feedback)}>Save grade</button></div></>}</article>;
    })}<h3>Activity timeline</h3><ol className="event-list">{events.map(e => <li key={e._id}><strong>{e.type.replaceAll('_', ' ')}</strong>{e.details?.questionId && <small> · Question {e.details.questionId}</small>}<span>{fmt(e.createdAt)} · {e.source}</span></li>)}</ol></section>;
}
