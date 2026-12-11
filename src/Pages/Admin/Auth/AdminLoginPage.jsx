import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_URL } from "../../../Constants/File";
import { ArrowLeft, BookOpen, LockKeyhole } from "lucide-react";
import Footer from "../../Footer";
import axios from "axios";

function AdminLogin() {
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/admin/auth/login`, credentials);
      if (res.data.Error === false) {
        localStorage.setItem("adminLoggedIn", "true");
        navigate("/admin");
      } else setError(res.data.Error || "Login failed. Please try again.");
    } catch (err) {
      setError(err.response?.data?.Error || "Could not connect. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="site-shell">
      <header className="site-header"><Link className="brand" to="/"><span className="brand-mark"><BookOpen size={21} /></span><span>Assignment <strong>Hub</strong></span></Link><span className="header-note">Instructor access</span></header>
      <main className="auth-main">
        <div className="auth-intro"><span className="eyebrow">Instructor workspace</span><h1>Welcome back.</h1><p>Sign in to prepare lessons and keep assignments organized.</p></div>
        <div className="auth-card">
          <Link to="/" className="back-link"><ArrowLeft size={17} /> Back to home</Link>
          <span className="role-icon"><LockKeyhole size={23} /></span>
          <h2>Admin sign in</h2>
          <p className="muted">Enter your credentials to continue.</p>
          {error && <div className="notice error" role="alert">{error}</div>}
          <form onSubmit={handleLogin} className="form-stack">
            <label>Username<input type="text" autoComplete="username" value={credentials.username} onChange={(e) => setCredentials({ ...credentials, username: e.target.value })} required /></label>
            <label>Password<input type="password" autoComplete="current-password" value={credentials.password} onChange={(e) => setCredentials({ ...credentials, password: e.target.value })} required /></label>
            <button className="button button-primary button-wide" type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default AdminLogin;
