import { ArrowRight, BookOpen, CheckCircle2, ClipboardList, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "./Footer";

function SelectionPage() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <Link className="brand" to="/"><span className="brand-mark"><BookOpen size={21} /></span><span>Assignment <strong>Hub</strong></span></Link>
        <nav className="header-actions" aria-label="Sign in"><Link className="text-button" to="/admin/login">Instructor sign in</Link><Link className="button button-primary" to="/student/login">Student sign in <ArrowRight size={16} /></Link></nav>
      </header>
      <main className="home-main home-refresh">
        <section className="home-stage">
          <div className="home-stage-copy"><span className="eyebrow">Your classroom, in one place</span><h1>Everything you need to <em>keep learning.</em></h1><p>Assignments, quizzes, and progress come together in a simple space for students and instructors.</p><div className="home-actions"><Link className="button button-primary" to="/student/login">Go to student portal <ArrowRight size={17} /></Link><Link className="button button-secondary" to="/admin/login">Open instructor workspace</Link></div><div className="home-proof"><CheckCircle2 size={17} /> Your work and results stay connected to your account.</div></div>
          <div className="home-visual" aria-hidden="true"><div className="visual-orbit visual-orbit-one"/><div className="visual-orbit visual-orbit-two"/><div className="visual-card visual-card-main"><span className="visual-card-icon"><ClipboardList size={20}/></span><span className="visual-label">Today in your hub</span><strong>Ready for what’s next</strong><span className="visual-rule"/><span className="visual-task"><span className="visual-dot"/> Assignments</span><span className="visual-task"><span className="visual-dot"/> Quizzes</span><span className="visual-task"><span className="visual-dot"/> Your profile</span></div><div className="visual-card visual-card-small"><Sparkles size={18}/><span>Learn at your pace</span></div></div>
        </section>
        <section className="role-section" aria-label="Choose your workspace">
          <div className="section-topline"><div><span className="eyebrow">Find your space</span><h2>Choose where to begin</h2></div></div>
          <div className="role-grid">
            <Link className="role-card" to="/student/login"><span className="role-icon"><GraduationCap size={24} /></span><span className="role-copy"><span className="eyebrow">For students</span><strong>Student portal</strong><small>Student quizzes, assignments, and your profile</small></span><span className="role-arrow">Sign in <ArrowRight size={17}/></span></Link>
            <Link className="role-card role-card-admin" to="/admin/login"><span className="role-icon"><ShieldCheck size={23} /></span><span className="role-copy"><span className="eyebrow">For instructors</span><strong>Instructor workspace</strong><small>Create student accounts and manage assignments and quizzes.</small></span><span className="role-arrow">Sign in <ArrowRight size={17}/></span></Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default SelectionPage;
