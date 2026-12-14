import { BookOpen, Clock3, Wifi, WifiOff } from 'lucide-react';

const clock = seconds => `${Math.floor(Math.max(0, seconds) / 60).toString().padStart(2, '0')}:${Math.floor(Math.max(0, seconds) % 60).toString().padStart(2, '0')}`;

export default function QuizExamHeader({ title, index, total, remaining, online = true, saveState, preview = false }) {
  const progress = total ? Math.round(((index + 1) / total) * 100) : 0;
  return <header className="exam-header">
    <div className="exam-header-main"><span className="exam-header-mark"><BookOpen size={20}/></span><div><span className="exam-overline">{preview ? 'Student view preview' : 'Assessment in progress'}</span><strong>{title || 'Untitled quiz'}</strong></div></div>
    <div className="exam-header-status"><span className="exam-position">Question <strong>{total ? index + 1 : 0}</strong> of {total}</span><span className={`exam-time${!preview && remaining <= 60 ? ' urgent' : ''}`} aria-live={!preview && remaining === 60 ? 'polite' : 'off'}><Clock3 size={17}/>{clock(remaining)}</span><span className="save-indicator">{preview ? null : online ? <Wifi size={15}/> : <WifiOff size={15}/>} {saveState}</span></div>
    <div className="exam-progress" role="progressbar" aria-label="Quiz position" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${progress}%` }}/></div>
  </header>;
}
