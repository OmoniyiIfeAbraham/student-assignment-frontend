import { ArrowRight, BookOpen, GraduationCap, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "./Footer";

function SelectionPage() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <Link className="brand" to="/"><span className="brand-mark"><BookOpen size={21} /></span><span>Assignment <strong>Hub</strong></span></Link>
        <span className="header-note">A space for focused learning</span>
      </header>
      <main className="home-main">
        <section className="home-hero">
          <div className="eyebrow">Welcome to your classroom</div>
          <h1>Every great lesson<br /><em>starts somewhere.</em></h1>
          <p>Find your work, explore new ideas, and keep your learning moving forward. Choose where you would like to begin.</p>
        </section>
        <section className="role-section" aria-label="Choose your view">
          <div className="section-topline"><span className="eyebrow">Explore the hub</span><span className="muted-small">Select your space</span></div>
          <div className="role-grid">
            <Link className="role-card" to="/student/harold"><span className="role-icon"><GraduationCap size={24} /></span><span className="role-copy"><span className="eyebrow">Student workspace</span><strong>Harold's assignments</strong><small>Open lessons and upcoming work</small></span><ArrowRight size={20} /></Link>
            <Link className="role-card" to="/student/hera"><span className="role-icon"><GraduationCap size={24} /></span><span className="role-copy"><span className="eyebrow">Student workspace</span><strong>Hera's assignments</strong><small>Open lessons and upcoming work</small></span><ArrowRight size={20} /></Link>
            <Link className="role-card role-card-admin" to="/admin/login"><span className="role-icon"><ShieldCheck size={23} /></span><span className="role-copy"><span className="eyebrow">Instructor workspace</span><strong>Admin dashboard</strong><small>Create and manage assignments</small></span><ArrowRight size={20} /></Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default SelectionPage;
