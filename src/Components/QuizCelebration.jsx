import { useEffect, useState } from 'react';
import { Award, Crown, Medal, Sparkles, Star, Trophy } from 'lucide-react';

const variants = {
  bronze: [{ name: 'Confetti burst', effect: 'confetti', Icon: Sparkles }, { name: 'Floating stars', effect: 'stars', Icon: Star }, { name: 'Achievement badge', effect: 'badge', Icon: Award }],
  silver: [{ name: 'Double confetti', effect: 'double', Icon: Sparkles }, { name: 'Trophy entrance', effect: 'trophy', Icon: Trophy }, { name: 'Achievement rings', effect: 'rings', Icon: Award }],
  gold: [{ name: 'Gold confetti', effect: 'goldrain', Icon: Sparkles }, { name: 'Gold medal', effect: 'medal', Icon: Medal }, { name: 'Firework trails', effect: 'fireworks', Icon: Star }],
  perfect: [{ name: 'Grand confetti', effect: 'grand', Icon: Sparkles }, { name: 'Championship trophy', effect: 'champion', Icon: Trophy }, { name: 'Perfect-score reveal', effect: 'reveal', Icon: Crown }]
};
export const scoreTier = percentage => percentage === 100 ? 'perfect' : percentage >= 90 ? 'gold' : percentage >= 80 ? 'silver' : percentage >= 70 ? 'bronze' : null;
export default function QuizCelebration({ percentage, attemptId }) {
  const tier = scoreTier(percentage);
  const storageKey = `quiz-celebration:${sessionStorage.getItem('studentId')}:${attemptId}:${percentage}`;
  const [choice] = useState(() => {
    if (!tier) return { index: 0, first: false };
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (stored && Number.isInteger(stored.index) && stored.index >= 0 && stored.index < 3) return { index: stored.index, first: false };
      return { index: Math.floor(Math.random() * 3), first: true };
    } catch { return { index: Math.floor(Math.random() * 3), first: true }; }
  });
  const [active, setActive] = useState(choice.first), [run, setRun] = useState(0);
  useEffect(() => { if (tier && choice.first) try { localStorage.setItem(storageKey, JSON.stringify({ index: choice.index, seenAt: Date.now() })); } catch {} }, [tier, choice, storageKey]);
  useEffect(() => { if (!active) return; const timeout = setTimeout(() => setActive(false), 5200); return () => clearTimeout(timeout); }, [active, run]);
  if (!tier) return null;
  const variant = variants[tier][choice.index];
  const Icon = variant.Icon;
  return <div className={`celebration celebration-${tier}`}><div key={run} className={`celebration-stage effect-${variant.effect} ${active ? 'playing' : ''}`} aria-hidden="true"><div className="celebration-rings"><i /><i /><i /></div><div className="celebration-particles">{Array.from({ length: tier === 'perfect' ? 28 : tier === 'gold' ? 22 : tier === 'silver' ? 18 : 12 }, (_, i) => <span key={i} style={{ '--i': i, '--x': `${(i - 14) * 8}px`, '--angle': `${i * 137.5}deg`, '--delay': `${(i % 8) * 0.08}s` }} />)}</div><div className="celebration-emblem"><Icon size={tier === 'perfect' ? 52 : 42} strokeWidth={1.6} /></div></div><p className="celebration-caption">{variant.name}</p><button type="button" className="button button-plain" onClick={() => { setRun(n => n + 1); setActive(true); }}>Replay celebration</button></div>;
}
