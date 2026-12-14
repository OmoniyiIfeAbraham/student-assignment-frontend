# Assignment Hub frontend

React frontend for the existing assignment pages and the new quiz and assessment workflow. Administrators can build, publish, monitor, grade, release and export quizzes. Students sign in to take assigned quizzes and view released results. The existing Harold and Hera assignment pages remain available.

Quiz questions support secure uploaded images with alternative text. The admin workspace includes per-question analytics, score and status charts. The notification bell shows in-app updates and lets users configure email and browser push when the backend has SMTP and VAPID settings. High scores show one of three saved celebration variants per tier, with a replay control and reduced-motion support.

## Local setup

1. Install dependencies with `npm ci`.
2. For local development, the app connects to `http://localhost:5000/api` by default. For deployment, set `REACT_APP_API_URL` to the URL of the updated backend before building; an older backend returns 404 for quiz routes.
3. Configure and start the backend and MongoDB as described in [the backend quiz guide](../backend/QUIZ_FEATURE.md).
4. Run `npm start`. Open the home page at `http://localhost:3000`.

There is no default administrator password in the new setup. The backend creates the initial administrator only when `ADMIN_USERNAME` and `ADMIN_PASSWORD` are configured and that account does not already exist. Student accounts are created and managed by an administrator. Students sign in with the username and password provided by their administrator.

## Routes

- `/admin/login`: administrator sign-in.
- `/admin/dashboard`: existing assignment management.
- `/admin/quizzes`: quiz management, question builder, monitoring, grading and results.
- `/admin/students`: create student accounts and view their assignments, quizzes and attempt history.
- `/student/login`: student quiz sign-in.
- `/student/dashboard`: authenticated dashboard for assignments, quizzes and profile.
- `/student/quizzes`: redirects to the student dashboard.
- `/student/quizzes/:id`: quiz details and readiness.
- `/student/quiz-attempts/:id`: exam, submission status, result and review.

## Verification

Run `npm run build` for a production bundle and `CI=true npm test -- --watch=false` for the frontend tests. Configure HTTPS for deployment. The browser uses local storage for a pending answer snapshot; the server remains authoritative for deadlines, saved answers, grading and release. See [the backend quiz guide](../backend/QUIZ_FEATURE.md) for API, recovery and operational details.
