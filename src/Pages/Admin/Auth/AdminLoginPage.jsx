import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, message } from "../../../quizApi";
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import Footer from "../../Footer";

function AdminLogin() {
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post('/admin/auth/login', { username: credentials.username.trim(), password: credentials.password });
      if (res.data.Error === false) {
        localStorage.setItem("adminToken", res.data.token);
        localStorage.setItem("adminLoggedIn", "true");
        navigate("/admin", { replace: true });
      } else setError(res.data.Error || "Login failed. Please try again.");
    } catch (err) {
      setError(message(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="site-shell">
      <header className="site-header"><Link className="brand" to="/"><span className="brand-mark"><BookOpen size={21} /></span><span>Assignment <strong>Hub</strong></span></Link><Link className="text-button" to="/student/login">Student sign in <ArrowRight size={15}/></Link></header>
      <main className="auth-main auth-refresh">
        <div className="auth-intro"><span className="eyebrow">Instructor workspace</span><h1>Lead the way in <em>learning.</em></h1><p>Manage student accounts, prepare assignments, and keep every quiz in one organized place.</p><div className="auth-feature"><ShieldCheck size={19}/> Secure access for instructors</div></div>
        <div className="auth-card">
          <Link to="/" className="back-link"><ArrowLeft size={17} /> Back to home</Link>
          <span className="role-icon"><LockKeyhole size={23} /></span>
          <h2>Instructor sign in</h2>
          <p className="muted">Enter your admin username and password.</p>
          {error && <div className="notice error" role="alert">{error}</div>}
          <form onSubmit={handleLogin} className="form-stack">
            <label>Username<input type="text" autoComplete="username" autoFocus value={credentials.username} onChange={(e) => setCredentials({ ...credentials, username: e.target.value })} required /></label>
            <label>Password<span className="password-field"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={credentials.password} onChange={(e) => setCredentials({ ...credentials, password: e.target.value })} required /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span></label>
            <button className="button button-primary button-wide" type="submit" disabled={loading}>{loading ? "Signing in…" : <>Sign in <ArrowRight size={17}/></>}</button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default AdminLogin;
