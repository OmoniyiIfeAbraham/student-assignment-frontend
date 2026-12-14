import "./App.css";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import SelectionPage from "./Pages/SelectionPage";
import AdminLogin from "./Pages/Admin/Auth/AdminLoginPage";
import AdminDashboard from "./Pages/Admin/AdminDashboardPage";
import StudentView from "./Pages/Student/StudentViewPage";
import ProtectedRoute from "./Routes/ProtectedRoute";
import QuizManagement from './Pages/Admin/QuizManagement';
import AdminStudents from './Pages/Admin/AdminStudents';
import { QuizReadiness, QuizExam, AttemptStatus } from './Pages/Student/QuizStudent';
import StudentLoginPage from './Pages/Student/StudentLoginPage';
import StudentDashboard from './Pages/Student/StudentDashboard';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<SelectionPage />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/student/:studentName" element={<StudentView />} />
        <Route path="/admin/quizzes" element={<ProtectedRoute><QuizManagement /></ProtectedRoute>} />
        <Route path="/admin/quizzes/:quizId" element={<ProtectedRoute><QuizManagement /></ProtectedRoute>} />
        <Route path="/admin/students" element={<ProtectedRoute><AdminStudents /></ProtectedRoute>} />
        <Route path="/student/login" element={<StudentLoginPage />} />
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/dashboard/quizzes" element={<StudentDashboard />} />
        <Route path="/student/dashboard/profile" element={<StudentDashboard />} />
        <Route path="/student/quizzes" element={<Navigate to="/student/dashboard/quizzes" replace />} />
        <Route path="/student/quizzes/:quizId" element={<QuizReadiness />} />
        <Route path="/student/exam/:attemptId" element={<QuizExam />} />
        <Route path="/student/quiz-attempts/:attemptId" element={<AttemptStatus />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
