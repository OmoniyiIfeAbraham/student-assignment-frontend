import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, ImagePlus, LogOut, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import MDEditor from "@uiw/react-md-editor";
import AssignmentContent, { AssignmentAttachments } from "../../Components/AssignmentContent";
import Footer from "../Footer";
import { api } from '../../quizApi';
import NotificationCenter, { disconnectPush } from '../../Components/NotificationCenter';

const blankForm = { studentId: "", studentName: "", title: "", content: "", dueDate: "" };
const dateLabel = (date) => new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

function AdminDashboard() {
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(blankForm);
  const [attachments, setAttachments] = useState([]);
  const [pending, setPending] = useState([]);
  const previews = useRef(new Set());
  const [search, setSearch] = useState("");
  const [studentFilter, setStudentFilter] = useState("all");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const activePreviews = previews.current;
    if (!localStorage.getItem('adminToken')) navigate("/admin/login");
    else fetchAllAssignments();
    return () => { activePreviews.forEach((url) => URL.revokeObjectURL(url)); };
  }, [navigate]);

  const fetchAllAssignments = async () => {
    try {
      const [res, accounts] = await Promise.all([api.get('/admin/assignments'), api.get('/auth/admin/students')]);
      if (res.data.Error === false) {
        setAssignments(res.data.assignments || []);
        setStudents(accounts.data.students || []);
      } else setError(res.data.Error || "Could not load assignments.");
    } catch (err) {
      setError(err.response?.data?.Error || "Could not load assignments. Please try again.");
    } finally { setLoading(false); }
  };

  const clearPending = () => {
    previews.current.forEach((url) => URL.revokeObjectURL(url));
    previews.current.clear();
    setPending([]);
  };

  const closeForm = () => {
    clearPending();
    setAttachments([]);
    setFormData(blankForm);
    setEditingId(null);
    setShowForm(false);
    setError("");
  };

  const openCreate = () => {
    closeForm();
    setMessage("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startEdit = (assignment) => {
    clearPending();
    setEditingId(assignment._id);
    setFormData({
      studentId: assignment.studentId?._id || assignment.studentId || '',
      studentName: assignment.studentName || '',
      title: assignment.title,
      content: assignment.content,
      dueDate: assignment.dueDate ? assignment.dueDate.split("T")[0] : "",
    });
    setAttachments(assignment.attachments || []);
    setError("");
    setMessage("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFiles = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (attachments.length + pending.length + files.length > 5) {
      setError("An assignment can have up to 5 images.");
      return;
    }
    if (files.some((file) => !["image/png", "image/jpeg", "image/gif", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)) {
      setError("Choose PNG, JPEG, GIF, or WebP images up to 5 MB each.");
      return;
    }
    setError("");
    const selected = files.map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { file, preview };
    });
    setPending((current) => [...current, ...selected]);
  };

  const removeImage = (kind, key) => {
    if (kind === "saved") setAttachments((current) => current.filter((image) => image.fileId !== key));
    else {
      URL.revokeObjectURL(key);
      previews.current.delete(key);
      setPending((current) => current.filter((image) => image.preview !== key));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!formData.content.trim()) {
      setError("Add questions or instructions before publishing.");
      return;
    }
    setSaving(true);
    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => data.append(key, value));
    data.append("attachmentIds", JSON.stringify(attachments.map((image) => image.fileId)));
    pending.forEach(({ file }) => data.append("images", file));
    try {
      const res = editingId
        ? await api.put(`/admin/assignments/${editingId}`, data)
        : await api.post('/admin/assignments', data);
      if (res.data.Error !== false) throw new Error(res.data.Error || "Could not save assignment.");
      closeForm();
      await fetchAllAssignments();
      setMessage(editingId ? "Assignment updated." : "Assignment created.");
    } catch (err) {
      setError(err.response?.data?.Error || err.message || "Could not save assignment. Please try again.");
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this assignment and its images?")) return;
    setError("");
    try {
      const res = await api.delete(`/admin/assignments/${id}`);
      if (res.data.Error !== false) throw new Error(res.data.Error || "Could not delete assignment.");
      await fetchAllAssignments();
      setMessage("Assignment deleted.");
    } catch (err) { setError(err.response?.data?.Error || err.message || "Could not delete assignment."); }
  };

  const filtered = assignments.filter((assignment) =>
    (studentFilter === "all" || (studentFilter.startsWith('legacy:') ? assignment.studentName === studentFilter.slice(7) && !assignment.studentId?._id : String(assignment.studentId?._id || assignment.studentId) === studentFilter)) &&
    `${assignment.title} ${assignment.content}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="site-shell">
      <header className="site-header"><Link className="brand" to="/"><span className="brand-mark"><BookOpen size={21} /></span><span>Assignment <strong>Hub</strong></span></Link><div className="header-actions"><NotificationCenter role="admin" /><Link className="text-button" to="/admin/students">Students</Link><Link className="text-button" to="/admin/quizzes">Quizzes</Link><span className="header-note">Instructor workspace</span><button className="text-button" onClick={async () => { await disconnectPush('admin'); localStorage.removeItem('adminToken'); localStorage.removeItem("adminLoggedIn"); navigate("/"); }}><LogOut size={16} /> Sign out</button></div></header>
      <main className="dashboard-main">
        <section className="page-intro"><div><span className="eyebrow">Instructor dashboard</span><h1>Teach with clarity.</h1><p>Prepare thoughtful assignments and keep every lesson in one place.</p></div><button className="button button-primary" onClick={openCreate}><Plus size={19} /> New assignment</button></section>
        <div className="dashboard-metrics"><div><strong>{assignments.length}</strong><span>Total assignments</span></div><div><strong>{students.length}</strong><span>Active students</span></div><div><strong>{assignments.filter(item => item.dueDate && new Date(item.dueDate) >= new Date()).length}</strong><span>Upcoming due dates</span></div></div>
        {error && <div className="notice error" role="alert">{error}</div>}
        {message && <div className="notice success" role="status">{message}</div>}
        {showForm && <section className="editor-panel" aria-label={editingId ? "Edit assignment" : "Create assignment"}>
          <div className="panel-heading"><div><span className="eyebrow">Assignment studio</span><h2>{editingId ? "Edit assignment" : "Create an assignment"}</h2></div><button className="icon-button" type="button" onClick={closeForm} aria-label="Close editor"><X size={20} /></button></div>
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-row"><label>Student<select required value={formData.studentId || (formData.studentName ? `legacy:${formData.studentName}` : '')} onChange={e => { const value=e.target.value; setFormData(current => value.startsWith('legacy:') ? { ...current, studentId:'', studentName:value.slice(7) } : { ...current, studentId:value, studentName:'' }); }}><option value="">Select student</option>{students.map(student => <option key={student._id} value={student._id}>{student.displayName} (@{student.username})</option>)}<option value="legacy:harold">Harold · existing legacy assignments</option><option value="legacy:hera">Hera · existing legacy assignments</option></select></label><label>Due date <span className="optional">optional</span><input type="date" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} /></label></div>
            <label>Assignment title<input type="text" placeholder="e.g. Introduction to fractions" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required /></label>
            <div><label className="field-label" htmlFor="assignment-editor">Questions and instructions</label><p className="field-help">Write in Markdown. The preview uses the same layout students will see.</p><div className="editor-wrap" data-color-mode="light"><MDEditor value={formData.content} onChange={(value) => setFormData((current) => ({ ...current, content: value || "" }))} height={420} preview="live" textareaProps={{ id: "assignment-editor", "aria-label": "Questions and instructions" }} /></div></div>
            <div className="upload-box"><div><span className="field-label">Images</span><p className="field-help">Add diagrams or reference images. PNG, JPEG, GIF, or WebP; up to 5 images, 5 MB each.</p></div><label className="button button-secondary upload-button"><ImagePlus size={18} /> Choose images<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple onChange={handleFiles} /></label></div>
            <AssignmentAttachments attachments={attachments} pending={pending} onRemove={removeImage} />
            <div className="form-actions"><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Publish assignment"}<ArrowRight size={17} /></button><button className="button button-plain" type="button" onClick={closeForm}>Cancel</button></div>
          </form>
        </section>}
        <section className="assignment-section"><div className="section-topline"><div><span className="eyebrow">Assignment archive</span><h2>All assignments</h2></div><span className="muted-small">{filtered.length} shown</span></div><div className="filter-bar"><label className="search-field"><Search size={18} /><input type="search" placeholder="Search assignments" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search assignments" /></label><select value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)} aria-label="Filter by student"><option value="all">All students</option>{students.map(student => <option key={student._id} value={student._id}>{student.displayName}</option>)}<option value="legacy:harold">Harold · legacy</option><option value="legacy:hera">Hera · legacy</option></select></div>
          {loading ? <div className="empty-state">Loading assignments…</div> : filtered.length === 0 ? <div className="empty-state"><BookOpen size={32} /><h3>{assignments.length ? "No matching assignments" : "Your classroom is ready"}</h3><p>{assignments.length ? "Try another search or student filter." : "Create your first assignment to get started."}</p></div> : <div className="assignment-list">{filtered.map((assignment) => <article className="assignment-card" key={assignment._id}><div className="card-top"><div className="card-meta"><span className="student-pill">{assignment.studentId?.displayName || assignment.studentName}</span><span><CalendarDays size={15} /> Posted {dateLabel(assignment.createdAt)}</span>{assignment.dueDate && <span><CalendarDays size={15} /> Due {dateLabel(assignment.dueDate)}</span>}</div><div className="card-actions"><button className="icon-button" onClick={() => startEdit(assignment)} aria-label={`Edit ${assignment.title}`} title="Edit"><Pencil size={18} /></button><button className="icon-button danger" onClick={() => handleDelete(assignment._id)} aria-label={`Delete ${assignment.title}`} title="Delete"><Trash2 size={18} /></button></div></div><h3>{assignment.title}</h3><AssignmentContent content={assignment.content} /><AssignmentAttachments attachments={assignment.attachments} /></article>)}</div>}
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default AdminDashboard;
