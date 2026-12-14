import AssignmentContent from './AssignmentContent';
import QuizImage from './QuizImage';

export default function QuizQuestion({ question: q, index, answer, onAnswer, attemptId }) {
  return <>
    <div className="exam-kicker">Question {index + 1} · {q.marks} marks</div>
    <div className="quiz-question-text"><AssignmentContent content={q.text} /></div>
    <QuizImage imageId={q.imageId} alt={q.imageAlt} attemptId={attemptId} />
    {q.codeSnippet && <pre className="quiz-code"><code>{q.codeSnippet}</code></pre>}
    {q.type === 'MCQ' ? <fieldset className="exam-options"><legend>Choose one answer</legend>{(q.options || []).map((o, optionIndex) => <label key={o.id} className={answer === o.id ? 'selected' : ''}><input type="radio" name={`answer-${q.id}`} aria-label={`Option ${String.fromCharCode(65 + optionIndex)}: ${o.text}`} checked={answer === o.id} onChange={() => onAnswer(o.id)} /><span className="exam-option-copy">{o.text}</span></label>)}</fieldset> : <div className="written-answer"><label htmlFor={`written-${q.id}`}>Your answer</label>{q.inputType === 'single' ? <input id={`written-${q.id}`} placeholder={q.placeholder || ''} value={answer || ''} maxLength={q.maxCharacters} spellCheck={!q.codeLanguage} autoCorrect={q.codeLanguage ? 'off' : 'on'} onChange={e => onAnswer(e.target.value)} /> : <textarea id={`written-${q.id}`} placeholder={q.placeholder || ''} className={q.codeLanguage ? 'code-answer' : ''} value={answer || ''} maxLength={q.maxCharacters} spellCheck={!q.codeLanguage} autoCorrect={q.codeLanguage ? 'off' : 'on'} autoCapitalize={q.codeLanguage ? 'off' : 'sentences'} onChange={e => onAnswer(e.target.value)} />}<span>{String(answer || '').length} / {q.maxCharacters} characters</span></div>}
  </>;
}
