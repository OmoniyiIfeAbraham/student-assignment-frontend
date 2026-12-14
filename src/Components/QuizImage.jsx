import { useEffect, useState } from 'react';
import { api } from '../quizApi';

export default function QuizImage({ imageId, alt, attemptId }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (!imageId) return;
    setSrc('');
    let live = true;
    let objectUrl = '';
    const path = attemptId ? `/student/quiz-attempts/${attemptId}/images/${imageId}` : `/admin/quizzes/images/${imageId}`;
    api.get(path, { responseType: 'blob' }).then(response => {
      objectUrl = URL.createObjectURL(response.data);
      if (live) setSrc(objectUrl);
      else URL.revokeObjectURL(objectUrl);
    }).catch(() => { if (live) setSrc(''); });
    return () => { live = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [imageId, attemptId]);
  if (!imageId) return null;
  return src ? <img className="quiz-question-image" src={src} alt={alt || 'Question illustration'} /> : <p className="field-help">Loading question image…</p>;
}
