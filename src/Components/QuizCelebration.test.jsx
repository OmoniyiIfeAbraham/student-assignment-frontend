import { fireEvent, render, screen } from '@testing-library/react';
import QuizCelebration, { scoreTier } from './QuizCelebration';

test('score tiers use the requested thresholds', () => {
  expect(scoreTier(69.99)).toBeNull();
  expect(scoreTier(70)).toBe('bronze');
  expect(scoreTier(80)).toBe('silver');
  expect(scoreTier(90)).toBe('gold');
  expect(scoreTier(100)).toBe('perfect');
});

test('celebration choice persists and does not replay automatically', () => {
  sessionStorage.setItem('studentId', 'celebration-test-student');
  localStorage.removeItem('quiz-celebration:celebration-test-student:attempt-one:85');
  const first = render(<QuizCelebration percentage={85} attemptId="attempt-one" />);
  expect(first.container.querySelector('.celebration-stage')).toHaveClass('playing');
  const label = first.container.querySelector('.celebration-caption').textContent;
  first.unmount();
  const second = render(<QuizCelebration percentage={85} attemptId="attempt-one" />);
  expect(second.container.querySelector('.celebration-caption').textContent).toBe(label);
  expect(second.container.querySelector('.celebration-stage')).not.toHaveClass('playing');
  fireEvent.click(screen.getByRole('button', { name: 'Replay celebration' }));
  expect(second.container.querySelector('.celebration-stage')).toHaveClass('playing');
});
