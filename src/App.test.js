import { render, screen } from '@testing-library/react';
import SelectionPage from './Pages/SelectionPage';

jest.mock('react-router-dom', () => {
  const React = require('react');
  return {
    BrowserRouter: ({ children }) => children,
    Routes: ({ children }) => React.Children.toArray(children)[0].props.element,
    Route: () => null,
    Navigate: () => null,
    Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
    useNavigate: () => () => {},
    useParams: () => ({}),
  };
}, { virtual: true });

test('links to student quizzes and instructor sign in', () => {
  render(<SelectionPage />);
  expect(screen.getByRole('link', { name: /student quizzes/i })).toHaveAttribute('href', '/student/login');
  expect(screen.getByRole('link', { name: /admin dashboard/i })).toHaveAttribute('href', '/admin/login');
});
