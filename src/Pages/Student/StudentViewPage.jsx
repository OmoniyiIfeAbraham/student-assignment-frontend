import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { API_URL } from "../../Constants/File";
import { ArrowLeft, BookOpen, CalendarDays } from "lucide-react";
import AssignmentContent, { AssignmentAttachments } from "../../Components/AssignmentContent";
import Footer from "../Footer";
import axios from "axios";

const dateLabel = (date) => new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

function StudentView() {
  const { studentName } = useParams();
  const name = studentName.charAt(0).toUpperCase() + studentName.slice(1);
  const [assignments, setAssignments] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    axios.get(`${API_URL}/assignments/${studentName}`).then((res) => {
      if (!active) return;
      if (res.data.Error === false) setAssignments(res.data.assignments || []);
      else setError(res.data.Error || "Could not load assignments.");
    }).catch((err) => {
      if (active) setError(err.response?.data?.Error || "Could not load assignments. Please try again.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [studentName]);

  return (
    <div className="site-shell">
      <header className="site-header"><Link className="brand" to="/"><span className="brand-mark"><BookOpen size={21} /></span><span>Assignment <strong>Hub</strong></span></Link><Link className="back-link" to="/"><ArrowLeft size={17} /> All spaces</Link></header>
      <main className="student-main">
        <section className="page-intro student-intro"><div><span className="eyebrow">Student workspace / {name}</span><h1>Learning starts here, {name}.</h1><p>Your assignments, resources, and next steps are collected below.</p></div><div className="count-badge"><strong>{assignments.length}</strong><span>{assignments.length === 1 ? "assignment" : "assignments"}</span></div></section>
        {error && <div className="notice error" role="alert">{error}</div>}
        <section className="assignment-section"><div className="section-topline"><div><span className="eyebrow">Your learning library</span><h2>Assignments</h2></div><span className="muted-small">Newest first</span></div>
          {loading ? <div className="empty-state">Loading assignments…</div> : error ? null : !assignments.length ? <div className="empty-state"><BookOpen size={32} /><h3>No assignments yet</h3><p>Check back soon for your next lesson.</p></div> : <div className="assignment-list">{assignments.map((assignment, index) => <article className="assignment-card student-card" key={assignment._id}><div className="card-meta"><span className="lesson-index">Lesson {String(assignments.length - index).padStart(2, "0")}</span><span><CalendarDays size={15} /> Posted {dateLabel(assignment.createdAt)}</span>{assignment.dueDate && <span><CalendarDays size={15} /> Due {dateLabel(assignment.dueDate)}</span>}</div><h3>{assignment.title}</h3><AssignmentContent content={assignment.content} /><AssignmentAttachments attachments={assignment.attachments} /></article>)}</div>}
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default StudentView;
