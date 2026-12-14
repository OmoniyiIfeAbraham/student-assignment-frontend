import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CheckCircle2, Clock3, Wifi, WifiOff } from 'lucide-react';
import { api, message } from '../../quizApi';
import QuizImage from '../../Components/QuizImage';
import NotificationCenter, { disconnectPush } from '../../Components/NotificationCenter';
import QuizCelebration from '../../Components/QuizCelebration';
import '../../quiz.css';
const key = (studentId, attemptId) => `quiz-recovery:${studentId}:${attemptId}`;
const cleanupRecovery = studentId => {
  try {
    const prefix = `quiz-recovery:${studentId}:`;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const name = localStorage.key(i);
      if (name?.startsWith(prefix)) {
        const data = JSON.parse(localStorage.getItem(name) || 'null');
        if (data?.updatedAt && data.updatedAt < Date.now() - 30 * 86400000) localStorage.removeItem(name);
      }
    }
  } catch {}
};
const stamp = v => v ? new Date(v).toLocaleString('en-NG', {
  timeZone: 'Africa/Lagos',
  dateStyle: 'medium',
  timeStyle: 'short'
}) : '—';
const secs = n => `${Math.floor(Math.max(0, n) / 60).toString().padStart(2, '0')}:${Math.floor(Math.max(0, n) % 60).toString().padStart(2, '0')}`;
const reviewCategory = q => !q.answer?.value ? 'unanswered' : q.answer.awardedMarks === q.marks ? 'correct' : q.answer.awardedMarks > 0 ? 'partial' : 'incorrect';
const storageAvailable = () => {
  try {
    localStorage.setItem('quiz-storage-check', '1');
    localStorage.removeItem('quiz-storage-check');
    sessionStorage.setItem('quiz-storage-check', '1');
    sessionStorage.removeItem('quiz-storage-check');
    return true;
  } catch {
    return false;
  }
};
const uuid = () => crypto.randomUUID();
function Header() {
  return <header className="site-header"><Link className="brand" to="/"><span className="brand-mark"><BookOpen size={21} /></span>Assignment <strong>Hub</strong></Link><div className="header-actions"><NotificationCenter role="student" /><Link className="text-button" to="/student/quizzes">My quizzes</Link></div></header>;
}
export function StudentLogin() {
  const navigate = useNavigate(),
    [username, setUsername] = useState(''),
    [password, setPassword] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  return <div className="site-shell"><Header /><main className="auth-main"><div className="auth-intro"><span className="eyebrow">Student portal</span><h1>Welcome back.</h1><p>Sign in with the username and password your instructor provided to open your assignments, quizzes, and profile.</p></div><section className="auth-card"><Link className="back-link" to="/"><ArrowLeft size={16} /> Home</Link><h2>Student sign in</h2>{error && <div className="notice error" role="alert">{error}</div>}<form className="form-stack" onSubmit={async e => {
          e.preventDefault();
          setBusy(true);
          try {
            const r = await api.post('/auth/student/login', {
              username,
              password
            });
            sessionStorage.setItem('studentToken', r.data.token);
            sessionStorage.setItem('studentId', r.data.student.id);
            sessionStorage.setItem('studentName', r.data.student.displayName);
            cleanupRecovery(r.data.student.id);
            navigate('/student/dashboard');
          } catch (err) {
            setError(message(err));
          } finally {
            setBusy(false);
          }
        }}><label>Username<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required /></label><label>Password<input value={password} onChange={e => setPassword(e.target.value)} type="password" autoComplete="current-password" required /></label><button className="button button-primary" disabled={busy}>Sign in</button></form></section></main></div>;
}
export function StudentQuizzes() {
  const navigate = useNavigate(),
    [quizzes, setQuizzes] = useState([]),
    [now, setNow] = useState(Date.now()),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!sessionStorage.getItem('studentToken')) {
      navigate('/student/login');
      return;
    }
    api.get('/student/quizzes').then(r => setQuizzes(r.data.quizzes)).catch(e => setError(message(e))).finally(() => setLoading(false));
  }, [navigate]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  return <div className="site-shell"><Header /><main className="student-main quiz-page"><section className="page-intro"><div><span className="eyebrow">Student assessments</span><h1>Your quizzes, {sessionStorage.getItem('studentName') || 'student'}.</h1><p>Find upcoming assessments, submissions and released results.</p></div><button className="button button-plain" onClick={async () => {
          await disconnectPush('student');
          sessionStorage.clear();
          navigate('/student/login');
        }}>Sign out</button></section>{error && <div className="notice error" role="alert">{error}</div>}{loading ? <div className="empty-state">Loading quizzes…</div> : quizzes.length ? <div className="quiz-grid">{quizzes.map(q => {
          const a = q.attempts.at(-1);
          const label = q.status === 'ACTIVE' && q.attemptsRemaining > 0 ? 'Available' : a?.resultStatus === 'RELEASED' ? 'Result released' : a?.status === 'SUBMITTED' ? 'Awaiting results' : a?.status === 'IN_PROGRESS' ? 'Attempt interrupted' : q.status === 'SCHEDULED' ? 'Upcoming' : q.status;
          return <Link className="quiz-card" to={`/student/quizzes/${q.id}`} key={q.id}><span className="quiz-status">{label}</span><h2>{q.title}</h2><p>{q.description}</p><div className="quiz-meta"><span><Clock3 size={15} /> {q.durationMinutes} min</span><span>{q.questionCount} questions</span><span>{q.status === 'SCHEDULED' && q.availableAt ? `In ${Math.max(1, Math.ceil((new Date(q.availableAt).getTime() - now) / 60000))} min` : stamp(q.availableAt)}</span></div></Link>;
        })}</div> : <div className="empty-state"><BookOpen size={30} /><h3>No quizzes assigned</h3><p>Your instructor will publish assessments here.</p></div>}</main></div>;
}
export function QuizReadiness() {
  const {
      quizId
    } = useParams(),
    navigate = useNavigate(),
    [quiz, setQuiz] = useState(null),
    [error, setError] = useState(''),
    [ack, setAck] = useState(false),
    [busy, setBusy] = useState(false),
    [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    api.get(`/student/quizzes/${quizId}`).then(r => setQuiz(r.data.quiz)).catch(e => setError(message(e)));
    const f = () => setOnline(navigator.onLine);
    window.addEventListener('online', f);
    window.addEventListener('offline', f);
    return () => {
      window.removeEventListener('online', f);
      window.removeEventListener('offline', f);
    };
  }, [quizId]);
  const start = async () => {
    setError('');
    if (!quiz || !ack || !online) return;
    setBusy(true);
    try {
      if (quiz.strictMode) {
        if (!document.documentElement.requestFullscreen) throw Error('This browser does not support required fullscreen mode. Ask your instructor about compatibility mode.');
        await document.documentElement.requestFullscreen();
        if (!document.fullscreenElement) throw Error('Fullscreen could not be confirmed.');
      }
      const startScope = `quiz-start:${sessionStorage.getItem('studentId')}:${quizId}`;
      const startKey = sessionStorage.getItem(startScope) || uuid();
      sessionStorage.setItem(startScope, startKey);
      const r = await api.post(`/student/quizzes/${quizId}/start`, {
        startKey,
        fullscreen: !!document.fullscreenElement
      });
      sessionStorage.removeItem(startScope);
      navigate(`/student/exam/${r.data.attempt.id}`, {
        state: {
          attempt: r.data.attempt
        },
        replace: true
      });
    } catch (e) {
      setError(message(e));
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } finally {
      setBusy(false);
    }
  };
  const recent = quiz?.attempts?.at(-1);
  const canStart = quiz?.status === 'ACTIVE' && quiz?.attemptsRemaining > 0 && recent?.status !== 'IN_PROGRESS';
  const readyStorage = storageAvailable();
  return <div className="site-shell"><Header /><main className="student-main quiz-page"><Link className="back-link" to="/student/quizzes"><ArrowLeft size={16} /> All quizzes</Link>{error && <div className="notice error" role="alert">{error}</div>}{quiz && <><section className="page-intro"><div><span className="eyebrow">Assessment instructions</span><h1>{quiz.title}</h1><p>{quiz.description}</p></div></section><div className="quiz-metrics"><div><strong>{quiz.questionCount}</strong><span>Questions</span></div><div><strong>{quiz.durationMinutes}</strong><span>Minutes</span></div><div><strong>{quiz.totalMarks}</strong><span>Marks</span></div></div><section className="quiz-panel"><h2>Before you begin</h2><p className="preserve">{quiz.instructions}</p><ul className="rules"><li>Your timer starts after the server creates the attempt. You can move freely between questions.</li><li>Answers save on this device and synchronize with the server while connected.</li><li>Leaving fullscreen, hiding this page, refreshing or navigating away may end the attempt immediately.</li><li>When time expires, the quiz submits automatically. A failed submission can be retried without restarting.</li><li>Results are visible only after your instructor releases them.</li></ul><div className="quiz-meta"><span>Status: {quiz.status}</span><span>Available: {stamp(quiz.availableAt)}</span><span>Closes: {stamp(quiz.closesAt)}</span><span>{online ? 'Connected' : 'Offline'}</span><span>{readyStorage ? 'Recovery storage ready' : 'Recovery storage unavailable'}</span></div>{!canStart && recent?.status === 'SUBMITTED' ? <Link className="button button-primary" to={`/student/quiz-attempts/${recent.id}`}>View submission</Link> : recent?.status === 'IN_PROGRESS' ? <Link className="button button-primary" to={`/student/quiz-attempts/${recent.id}`}>Recover submission</Link> : <><label className="ack"><input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} /> I understand and accept the examination rules.</label><button className="button button-primary" onClick={start} disabled={!ack || !online || !readyStorage || busy || quiz.status !== 'ACTIVE' || (quiz.strictMode && !document.documentElement.requestFullscreen)}>{busy ? 'Starting…' : 'Start quiz'}</button></>}</section>{quiz.attempts.length > 0 && <section className="quiz-panel"><h2>Attempt history</h2>{quiz.attempts.map((a, i) => <Link key={a.id} className="attempt-row" to={`/student/quiz-attempts/${a.id}`}><strong>Attempt {i + 1}</strong><span>{a.status}</span><span>{a.resultStatus}</span><span>{stamp(a.submittedAt)}</span></Link>)}</section>}</>}</main></div>;
}
export function QuizExam() {
  const {
      attemptId
    } = useParams(),
    navigate = useNavigate();
  const [attempt, setAttempt] = useState(null),
    [answers, setAnswers] = useState({}),
    [flags, setFlags] = useState({}),
    [index, setIndex] = useState(0),
    [remaining, setRemaining] = useState(0),
    [saveState, setSaveState] = useState('Saved on this device'),
    [online, setOnline] = useState(navigator.onLine),
    [confirm, setConfirm] = useState(false),
    [showNavigator, setShowNavigator] = useState(false);
  const state = useRef({}),
    lock = useRef(false),
    offset = useRef(0),
    revision = useRef(0),
    timer = useRef(null),
    syncTimer = useRef(null);
  const persist = useCallback((patch = {}) => {
    const next = {
      ...state.current,
      ...patch,
      updatedAt: Date.now()
    };
    state.current = next;
    try {
      localStorage.setItem(key(sessionStorage.getItem('studentId'), attemptId), JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }, [attemptId]);
  const finish = useCallback(async reason => {
    if (lock.current) return;
    lock.current = true;
    clearTimeout(syncTimer.current);
    const s = state.current;
    const submissionId = s.submissionId || uuid();
    persist({
      submissionId,
      reason,
      pending: true
    });
    setSaveState('Submission pending');
    try {
      if (Object.keys(s.answers || {}).length) {
        const changes = Object.fromEntries(Object.entries(s.answers).map(([qid, value]) => [qid, value]));
        const next = revision.current + 1;
        await api.patch(`/student/quiz-attempts/${attemptId}/answers`, {
          sessionId: s.sessionId,
          revision: next,
          changes
        });
        revision.current = next;
      }
      await api.post(`/student/quiz-attempts/${attemptId}/submit`, {
        sessionId: s.sessionId,
        submissionId,
        reason
      });
      try {
        localStorage.removeItem(key(sessionStorage.getItem('studentId'), attemptId));
      } catch {}
      sessionStorage.removeItem(`quiz-origin:${attemptId}`);
      navigate(`/student/quiz-attempts/${attemptId}`, {
        replace: true
      });
    } catch (e) {
      persist({
        pending: true,
        error: message(e)
      });
      navigate(`/student/quiz-attempts/${attemptId}`, {
        replace: true
      });
    }
  }, [attemptId, navigate, persist]);
  useEffect(() => {
    let active = true;
    const initial = window.history.state?.usr?.attempt;
    if (!initial) {
      navigate(`/student/quiz-attempts/${attemptId}`, {
        replace: true
      });
      return;
    }
    if (initial.status !== 'IN_PROGRESS') {
      navigate(`/student/quiz-attempts/${attemptId}`, {
        replace: true
      });
      return;
    }
    const scope = key(sessionStorage.getItem('studentId'), attemptId);
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(scope) || 'null');
    } catch {}
    if (saved?.attemptId === attemptId && saved.pending) {
      navigate(`/student/quiz-attempts/${attemptId}`, {
        replace: true
      });
      return;
    }
    const originKey = `quiz-origin:${attemptId}`;
    const previousOrigin = sessionStorage.getItem(originKey);
    if (previousOrigin && previousOrigin !== String(performance.timeOrigin)) {
      persist({
        ...(saved || {}),
        attemptId,
        sessionId: initial.sessionId,
        pending: true,
        reason: 'PAGE_RELOAD_DETECTED',
        submissionId: saved?.submissionId || uuid()
      });
      navigate(`/student/quiz-attempts/${attemptId}`, {
        replace: true
      });
      return;
    }
    sessionStorage.setItem(originKey, String(performance.timeOrigin));
    const data = saved?.attemptId === attemptId ? saved : {
      attemptId,
      sessionId: initial.sessionId,
      answers: {},
      flags: {},
      revision: initial.revision || 0
    };
    state.current = data;
    persist(data);
    setAnswers(data.answers);
    setFlags(data.flags);
    setAttempt(initial);
    revision.current = data.revision || 0;
    offset.current = new Date(initial.serverTime).getTime() - Date.now();
    const tick = () => {
      if (!active) return;
      const left = Math.ceil((new Date(initial.effectiveDeadlineAt).getTime() - Date.now() - offset.current) / 1000);
      setRemaining(Math.max(0, left));
      if (left <= 0) finish('TIME_EXPIRED');
    };
    tick();
    timer.current = setInterval(tick, 1000);
    const pulse = async () => {
      try {
        const r = await api.post(`/student/quiz-attempts/${attemptId}/heartbeat`, {
          sessionId: initial.sessionId
        });
        offset.current = new Date(r.data.serverTime).getTime() - Date.now();
        if (r.data.status !== 'IN_PROGRESS') finish('SERVER_DEADLINE_ENFORCED');
      } catch {}
    };
    pulse();
    const heartbeat = setInterval(pulse, 20000);
    const onVisibility = () => {
      if (document.hidden) finish('PAGE_HIDDEN');
    };
    const onFullscreen = () => {
      if (initial.strictMode && !document.fullscreenElement) finish('FULLSCREEN_EXIT');
    };
    const onPagehide = () => {
      if (lock.current) return;
      persist({
        pending: true,
        reason: 'NAVIGATION_AWAY',
        submissionId: state.current.submissionId || uuid()
      });
      fetch(`${api.defaults.baseURL}/student/quiz-attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionStorage.getItem('studentToken')}`
        },
        body: JSON.stringify({
          sessionId: initial.sessionId,
          submissionId: state.current.submissionId,
          reason: 'NAVIGATION_AWAY'
        }),
        keepalive: true
      }).catch(() => {});
    };
    const onNetwork = () => setOnline(navigator.onLine);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('fullscreenchange', onFullscreen);
    window.addEventListener('pagehide', onPagehide);
    const onPopstate = () => finish('NAVIGATION_AWAY');
    window.addEventListener('popstate', onPopstate);
    window.addEventListener('online', onNetwork);
    window.addEventListener('offline', onNetwork);
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(`quiz:${sessionStorage.getItem('studentId')}:${attemptId}`) : null;
    if (channel) {
      channel.onmessage = event => {
        if (event.data === 'active') finish('CONCURRENT_SESSION');
      };
      channel.postMessage('active');
    }
    return () => {
      channel?.close();
      active = false;
      clearInterval(timer.current);
      clearInterval(heartbeat);
      clearTimeout(syncTimer.current);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('fullscreenchange', onFullscreen);
      window.removeEventListener('pagehide', onPagehide);
      window.removeEventListener('popstate', onPopstate);
      window.removeEventListener('online', onNetwork);
      window.removeEventListener('offline', onNetwork);
    };
  }, [attemptId, navigate, persist, finish]);
  const sync = useCallback(async () => {
    const s = state.current;
    if (lock.current) return;
    setSaveState('Saving…');
    const next = ++revision.current;
    try {
      await api.patch(`/student/quiz-attempts/${attemptId}/answers`, {
        sessionId: s.sessionId,
        revision: next,
        changes: s.answers
      });
      if (next > (state.current.revision || 0)) persist({
        revision: next
      });
      if (state.current.answers === s.answers) setSaveState('All answers saved');else {
        setSaveState('Saving…');
        clearTimeout(syncTimer.current);
        syncTimer.current = setTimeout(sync, 100);
      }
    } catch (e) {
      if (next >= (state.current.revision || 0)) setSaveState(navigator.onLine ? 'Unable to synchronize' : 'Waiting for connection');
    }
  }, [attemptId, persist]);
  const change = (qid, value) => {
    if (lock.current) return;
    const next = {
      ...state.current.answers,
      [qid]: value
    };
    setAnswers(next);
    const saved = persist({
      answers: next
    });
    setSaveState(saved ? 'Saved on this device' : 'Device storage unavailable');
    clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(sync, 650);
  };
  const flag = qid => {
    const next = {
      ...state.current.flags,
      [qid]: !state.current.flags?.[qid]
    };
    setFlags(next);
    persist({
      flags: next
    });
    api.post(`/student/quiz-attempts/${attemptId}/events`, {
      sessionId: state.current.sessionId,
      type: next[qid] ? 'QUESTION_FLAGGED' : 'QUESTION_UNFLAGGED',
      questionId: qid
    }).catch(() => {});
  };
  useEffect(() => {
    if (attempt?.questions?.[index]) api.post(`/student/quiz-attempts/${attemptId}/events`, {
      sessionId: attempt.sessionId,
      type: 'QUESTION_VIEWED',
      questionId: attempt.questions[index].id
    }).catch(() => {});
  }, [attempt, index, attemptId]);
  if (!attempt) return <div className="empty-state">Preparing examination…</div>;
  const q = attempt.questions[index],
    answered = Object.values(answers).filter(Boolean).length;
  return <div className="exam-shell"><header className="exam-header"><strong>{attempt.title}</strong><span>Question {index + 1} of {attempt.questions.length}</span><span className={remaining <= 60 ? 'timer urgent' : 'timer'} aria-live={remaining === 60 ? 'polite' : 'off'}>{secs(remaining)}</span><span className="save-indicator">{online ? <Wifi size={15} /> : <WifiOff size={15} />} {saveState}</span></header><main className="exam-layout"><section className="exam-content"><div className="exam-kicker">Question {index + 1} · {q.marks} marks</div><h1>{q.text}</h1><QuizImage imageId={q.imageId} alt={q.imageAlt} attemptId={attemptId} />{q.codeSnippet && <pre className="quiz-code"><code>{q.codeSnippet}</code></pre>}{q.type === 'MCQ' ? <fieldset className="exam-options"><legend>Choose one answer</legend>{q.options.map(o => <label key={o.id} className={answers[q.id] === o.id ? 'selected' : ''}><input type="radio" name={q.id} checked={answers[q.id] === o.id} onChange={() => change(q.id, o.id)} />{o.text}</label>)}</fieldset> : <div className="written-answer"><label htmlFor="written">Your answer</label>{q.inputType === 'single' ? <input id="written" placeholder={q.placeholder || ''} value={answers[q.id] || ''} maxLength={q.maxCharacters} spellCheck={!q.codeLanguage} autoCorrect={q.codeLanguage ? 'off' : 'on'} onChange={e => change(q.id, e.target.value)} /> : <textarea id="written" placeholder={q.placeholder || ''} className={q.codeLanguage ? 'code-answer' : ''} value={answers[q.id] || ''} maxLength={q.maxCharacters} spellCheck={!q.codeLanguage} autoCorrect={q.codeLanguage ? 'off' : 'on'} autoCapitalize={q.codeLanguage ? 'off' : 'sentences'} onChange={e => change(q.id, e.target.value)} />}<span>{(answers[q.id] || '').length} / {q.maxCharacters} characters</span></div>}<div className="exam-controls"><button className="button button-plain" onClick={() => change(q.id, null)}>Clear answer</button><button className="button button-secondary" onClick={() => flag(q.id)}>{flags[q.id] ? 'Unflag' : 'Flag for review'}</button><div className="exam-spacer" /><button className="button button-secondary" disabled={index === 0} onClick={() => {
            sync();
            setIndex(index - 1);
          }}>Previous</button><button className="button button-primary" disabled={index === attempt.questions.length - 1} onClick={() => {
            sync();
            setIndex(index + 1);
          }}>Next</button><button className="button button-plain" onClick={() => setConfirm(true)}>Submit</button></div></section><aside className="exam-navigator"><button className="navigator-toggle" onClick={() => setShowNavigator(!showNavigator)} aria-expanded={showNavigator}>Questions · {answered}/{attempt.questions.length}</button><div className={showNavigator ? 'navigator-body open' : 'navigator-body'}><h2>Questions</h2><p>{answered} of {attempt.questions.length} answered</p><div className="question-dots">{attempt.questions.map((item, i) => <button key={item.id} className={`${i === index ? 'current ' : ''}${answers[item.id] ? 'answered ' : ''}${flags[item.id] ? 'flagged' : ''}`} aria-label={`Question ${i + 1}${answers[item.id] ? ', answered' : ''}${flags[item.id] ? ', flagged' : ''}`} onClick={() => {
              sync();
              setIndex(i);
            }}>{i + 1}</button>)}</div><button className="button button-primary button-wide" onClick={() => setConfirm(true)}>Submit quiz</button></div></aside></main>{confirm && <div className="modal-backdrop"><div className="confirm-card" role="dialog" aria-modal="true" aria-label="Confirm submission"><h2>Submit your quiz?</h2><p>{answered} answered · {attempt.questions.length - answered} unanswered · {Object.values(flags).filter(Boolean).length} flagged · {secs(remaining)} remaining.</p><div className="quiz-actions"><button className="button button-secondary" onClick={() => setConfirm(false)}>Return to quiz</button><button className="button button-primary" onClick={() => finish('MANUAL_SUBMISSION')}>Confirm submission</button></div></div></div>}</div>;
}
export function AttemptStatus() {
  const {
      attemptId
    } = useParams(),
    navigate = useNavigate(),
    [status, setStatus] = useState(null),
    [result, setResult] = useState(null),
    [review, setReview] = useState(null),
    [reviewFilter, setReviewFilter] = useState('all'),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const scope = key(sessionStorage.getItem('studentId'), attemptId);
  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem(scope) || 'null');
    } catch {
      return null;
    }
  })();
  const pending = saved?.attemptId === attemptId && saved.pending;
  const load = useCallback(async () => {
    try {
      const r = await api.get(`/student/quiz-attempts/${attemptId}/submission-status`);
      setStatus(r.data);
      if (r.data.status === 'SUBMITTED' && !pending) {
        try {
          const x = await api.get(`/student/quiz-attempts/${attemptId}/result`);
          setResult(x.data.result);
        } catch (e) {
          if (e.response?.status !== 403) throw e;
        }
      }
    } catch (e) {
      setError(message(e));
    }
  }, [attemptId, pending]);
  useEffect(() => {
    if (!sessionStorage.getItem('studentToken')) navigate('/student/login');else load();
  }, [load, navigate]);
  const retry = async () => {
    setBusy(true);
    setError('');
    try {
      let current = await api.get(`/student/quiz-attempts/${attemptId}/submission-status`);
      if (current.data.status !== 'SUBMITTED') {
        await api.post(`/student/quiz-attempts/${attemptId}/submit`, {
          sessionId: saved.sessionId,
          submissionId: saved.submissionId || uuid(),
          reason: saved.reason || 'UNKNOWN_INTERRUPTION'
        });
        current = await api.get(`/student/quiz-attempts/${attemptId}/submission-status`);
      }
      if (saved?.answers && JSON.stringify(saved.answers) !== JSON.stringify(current.data.answers)) {
        await api.post(`/student/quiz-attempts/${attemptId}/recover-submission`, {
          sessionId: saved.sessionId,
          submissionId: saved.submissionId,
          answers: saved.answers
        });
      }
      try {
        localStorage.removeItem(scope);
      } catch {}
      await load();
      window.location.reload();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };
  return <div className="site-shell"><Header /><main className="student-main quiz-page"><Link className="back-link" to="/student/quizzes"><ArrowLeft size={16} /> My quizzes</Link>{error && <div className="notice error" role="alert">{error}</div>}{pending ? <section className="quiz-panel"><h1>Your quiz has ended</h1><p>Your answers have been saved on this device, but we could not confirm submission. Please reconnect to the internet and retry. Do not clear browser data until submission is confirmed.</p><button className="button button-primary" disabled={busy} onClick={retry}>{busy ? 'Retrying…' : 'Retry submission'}</button></section> : status?.status === 'SUBMITTED' ? <><section className={`quiz-panel result-hero tier-${result?.percentage === 100 ? 'perfect' : result?.percentage >= 90 ? 'gold' : result?.percentage >= 80 ? 'silver' : result?.percentage >= 70 ? 'bronze' : 'plain'}`}><CheckCircle2 size={40} /><h1>Submission received</h1><p>Submitted {stamp(status.receipt?.submittedAt)} · {status.receipt?.reason?.replaceAll('_', ' ')}</p>{status.recoveryStatus === 'UNDER_REVIEW' && <p>A recovered answer snapshot is awaiting instructor review.</p>}{result ? <><QuizCelebration key={result.percentage} percentage={result.percentage} attemptId={attemptId} /><div className="score-ring" style={{
              '--score': `${Math.max(0, result.percentage)}%`
            }}><strong>{result.percentage}%</strong></div><h2>{result.percentage === 100 ? 'Perfect score!' : result.percentage >= 90 ? 'Outstanding achievement!' : result.percentage >= 80 ? 'Excellent performance!' : result.percentage >= 70 ? 'Good work!' : 'Keep practising. Every attempt helps you improve.'}</h2><p>{result.score} of {result.total} marks</p>{result.passed !== null && <p>{result.passed ? 'Passing score reached' : 'Keep practising toward the passing score'}</p>}<div className="quiz-metrics"><div><strong>{result.correct}</strong><span>Correct objective</span></div><div><strong>{result.incorrect}</strong><span>Incorrect objective</span></div><div><strong>{result.unanswered}</strong><span>Unanswered</span></div><div><strong>{result.objectiveScore}</strong><span>Objective marks</span></div><div><strong>{result.writtenScore}</strong><span>Written marks</span></div><div><strong>{Math.ceil(result.timeSpentSeconds / 60)}</strong><span>Minutes used</span></div></div>{result.reviewAvailable && <button className="button button-secondary" onClick={async () => {
              try {
                const r = await api.get(`/student/quiz-attempts/${attemptId}/review`);
                setReview(r.data.questions);
              } catch (e) {
                setError(message(e));
              }
            }}>Review answers</button>}</> : <p>Results are awaiting instructor release.</p>}</section>{review && <section className="quiz-panel"><h2>Answer review</h2><select aria-label="Filter answer review" value={reviewFilter} onChange={e => setReviewFilter(e.target.value)}><option value="all">All questions</option><option value="correct">Correct</option><option value="incorrect">Incorrect</option><option value="partial">Partially correct</option><option value="unanswered">Unanswered</option></select>{review.filter(q => reviewFilter === 'all' || reviewCategory(q) === reviewFilter).map(q => <article className={`review-question ${reviewCategory(q)}`} key={q.id}><span className="quiz-status">{reviewCategory(q).replace('partial', 'partially correct')}</span><h3>{q.text}</h3><QuizImage imageId={q.imageId} alt={q.imageAlt} attemptId={attemptId} /><p>Your answer: <span className="preserve">{q.type === 'MCQ' ? q.options.find(o => o.id === q.answer?.value)?.text || 'Unanswered' : q.answer?.value || 'Unanswered'}</span></p><p>Expected: <span className="preserve">{q.type === 'MCQ' ? q.options.find(o => o.id === q.correctOptionId)?.text : q.expectedAnswer}</span></p><p>{q.answer?.awardedMarks ?? 0} / {q.marks} marks</p>{q.explanation && <p>Explanation: {q.explanation}</p>}{q.answer?.feedback && <p>Feedback: {q.answer.feedback}</p>}</article>)}</section>}</> : <section className="quiz-panel"><h1>Checking submission</h1><p>This attempt has ended. Use recovery if the confirmation is missing.</p><button className="button button-secondary" onClick={load}>Check again</button></section>}</main></div>;
}
