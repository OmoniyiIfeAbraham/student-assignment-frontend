import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, GraduationCap } from 'lucide-react';
import { api, message } from '../../quizApi';
import Footer from '../Footer';

export default function StudentLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const signIn = async event => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/student/login', { username: username.trim(), password });
      sessionStorage.setItem('studentToken', data.token);
      sessionStorage.setItem('studentId', data.student.id);
      sessionStorage.setItem('studentName', data.student.displayName);
      try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const name = localStorage.key(i);
          if (!name?.startsWith(`quiz-recovery:${data.student.id}:`)) continue;
          const recovery = JSON.parse(localStorage.getItem(name) || 'null');
          if (recovery?.updatedAt && recovery.updatedAt < Date.now() - 30 * 86400000) localStorage.removeItem(name);
        }
      } catch {}
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  return <div className="site-shell auth-shell"><header className="site-header"><Link className="brand" to="/"><span className="brand-mark"><BookOpen size={21}/></span><span>Assignment <strong>Hub</strong></span></Link><Link className="text-button" to="/admin/login">Instructor sign in <ArrowRight size={15}/></Link></header><main className="auth-main auth-refresh"><div className="auth-intro"><span className="eyebrow">Student portal</span><h1>Your learning, <em>all together.</em></h1><p>See what is due, take your quizzes, and follow your progress from one dashboard.</p><div className="auth-feature"><GraduationCap size={20}/> Your instructor provides your username and password.</div></div><section className="auth-card"><Link className="back-link" to="/"><ArrowLeft size={16}/> Back to home</Link><span className="role-icon"><GraduationCap size={24}/></span><h2>Student sign in</h2><p className="muted">Welcome back. Enter your account details to continue.</p>{error && <div className="notice error" role="alert">{error}</div>}<form className="form-stack" onSubmit={signIn}><label>Username<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" autoFocus required /></label><label>Password<span className="password-field"><input value={password} onChange={e => setPassword(e.target.value)} type={showPassword ? 'text' : 'password'} autoComplete="current-password" required /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span></label><button className="button button-primary button-wide" disabled={busy}>{busy ? 'Signing in…' : <>Open my dashboard <ArrowRight size={17}/></>}</button></form></section></main><Footer/></div>;
}
