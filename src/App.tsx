import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import './utils/migrateUsers'; // Import migration utility for console access
// Import console filter to reduce browser extension noise
import './utils/consoleFilter';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import NewSignupPage from './pages/auth/NewSignupPage';
import AdminSignupPage from './pages/AdminSignupPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import AlumniDashboard from './pages/dashboard/AlumniDashboard';
import StudentDashboard from './pages/dashboard/StudentDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import MeetingPage from './pages/meetings/MeetingPage';
import CreateMeetingRedirect from './pages/meetings/CreateMeetingRedirect';
import ApplicantsPage from './pages/alumni/ApplicantsPage';
import ManageJobsPage from './pages/jobs/ManageJobsPage';
import MyApplicationsPage from './pages/jobs/MyApplicationsPage';
import PostJobPage from './pages/jobs/PostJobPage';
import JobsPage from './pages/jobs/JobsPage';
import AlumniJobsPage from './pages/alumni/AlumniJobsPage';
import StudentDirectoryPage from './pages/admin/StudentDirectoryPage';
import AlumniDirectoryPage from './pages/admin/AlumniDirectoryPage';
import StudentAlumniDirectoryPage from './pages/student/StudentAlumniDirectoryPage';
import StudentMentorshipPage from './pages/mentorship/StudentMentorshipPage';
import AlumniMentorshipPage from './pages/mentorship/AlumniMentorshipPage';
import AdminMentorshipPage from './pages/mentorship/AdminMentorshipPage';
import StudentChatPage from './pages/mentorship/StudentChatPage';
import AlumniChatPage from './pages/mentorship/AlumniChatPage';
import AdminEventsPage from './pages/events/AdminEventsPage';
import StudentEventsPage from './pages/events/StudentEventsPage';
import AlumniEventsPage from './pages/events/AlumniEventsPage';
import AdminSettingsPage from './pages/settings/AdminSettingsPage';
import AlumniSettingsPage from './pages/settings/AlumniSettingsPage';
import StudentSettingsPage from './pages/settings/StudentSettingsPage';
import UserManagementPage from './pages/admin/UserManagementPage';
import { StudentSocialPage, AlumniSocialPage } from './pages/social';
import AdminModerationPage from './pages/admin/AdminModerationPage';
import LeaderboardPage from './pages/alumni/LeaderboardPage';
import StudentLeaderboardPage from './pages/student/StudentLeaderboardPage';
import LoadingSpinner from './components/LoadingSpinner';


function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <NotificationProvider>
          <Router>
          <div className="min-h-screen text-white">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/load" element={<LoadingSpinner />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<NewSignupPage />} />
            <Route path="/signup-old" element={<SignupPage />} />
            <Route path="/admin-signup" element={<AdminSignupPage />} />
            <Route path="/admin/applicants" element={<ApplicantsPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute role="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/students"
              element={
                <ProtectedRoute role="admin">
                  <StudentDirectoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/alumni"
              element={
                <ProtectedRoute role="admin">
                  <AlumniDirectoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/events"
              element={
                <ProtectedRoute role="admin">
                  <AdminEventsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute role="admin">
                  <UserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/moderation"
              element={
                <ProtectedRoute role="admin">
                  <AdminModerationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/alumni/dashboard"
              element={
                <ProtectedRoute role="alumni">
                  <AlumniDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/alumni/social"
              element={
                <ProtectedRoute role="alumni">
                  <AlumniSocialPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/alumni/events"
              element={
                <ProtectedRoute role="alumni">
                  <AlumniEventsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/alumni/leaderboard"
              element={
                <ProtectedRoute role="alumni">
                  <LeaderboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/dashboard"
              element={
                <ProtectedRoute role="student">
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/social"
              element={
                <ProtectedRoute role="student">
                  <StudentSocialPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/events"
              element={
                <ProtectedRoute role="student">
                  <StudentEventsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/leaderboard"
              element={
                <ProtectedRoute role="student">
                  <StudentLeaderboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/jobs"
              element={
                <ProtectedRoute role="student">
                  <JobsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/alumni"
              element={
                <ProtectedRoute role="student">
                  <StudentAlumniDirectoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/alumni/alumni"
              element={
                <ProtectedRoute role="alumni">
                  <StudentAlumniDirectoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/manage-jobs"
              element={
                <ProtectedRoute role="admin">
                  <ManageJobsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/alumni/jobs"
              element={
                <ProtectedRoute role="alumni">
                  <AlumniJobsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/my-applications"
              element={
                <ProtectedRoute role="student">
                  <MyApplicationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/alumni/applicants"
              element={
                <ProtectedRoute role="alumni">
                  <ApplicantsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/applicants"
              element={
                <ProtectedRoute role="admin">
                  <ApplicantsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/alumni/post-a-job"
              element={
                <ProtectedRoute role="alumni">
                  <PostJobPage />
                </ProtectedRoute>
              }
            />

            {/* Alumni create meeting (auto-generate then redirect) */}
            <Route
              path="/alumni/create-meeting"
              element={
                <ProtectedRoute role="alumni">
                  <CreateMeetingRedirect />
                </ProtectedRoute>
              }
            />

            {/* Meetings */}
            <Route
              path="/meet/:roomId"
              element={
                <ProtectedRoute>
                  <MeetingPage />
                </ProtectedRoute>
              }
            />

            <Route 
              path="/student/mentorships" 
              element={
                <ProtectedRoute role="student">
                  <StudentMentorshipPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/student/chats" 
              element={
                <ProtectedRoute role="student">
                  <StudentChatPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/alumni/mentorships" 
              element={
                <ProtectedRoute role="alumni">
                  <AlumniMentorshipPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/alumni/chats" 
              element={
                <ProtectedRoute role="alumni">
                  <AlumniChatPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/mentorships" 
              element={
                <ProtectedRoute role="admin">
                  <AdminMentorshipPage />
                </ProtectedRoute>
              } 
            />
            
            {/* Settings Routes */}
            <Route 
              path="/admin/settings" 
              element={
                <ProtectedRoute role="admin">
                  <AdminSettingsPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/alumni/settings" 
              element={
                <ProtectedRoute role="alumni">
                  <AlumniSettingsPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/student/settings" 
              element={
                <ProtectedRoute role="student">
                  <StudentSettingsPage />
                </ProtectedRoute>
              } 
            />

            {/* Catch-all route - redirect to home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </div>
          </Router>
        </NotificationProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
