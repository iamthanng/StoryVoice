import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext';
import { AudioProvider } from './context/AudioContext';

// Global UI Components
import Toast from './components/Toast';
import ConfirmModal from './components/ConfirmModal';

// Layouts
import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';

// Guards
import ProtectedRoute from './components/ProtectedRoute';

// Public Pages
import HomePage from './pages/HomePage';
import BrowsePage from './pages/BrowsePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import StoryDetailPage from './pages/StoryDetailPage';
import ChapterPage from './pages/ChapterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DepositPage from './pages/DepositPage';
import FavoritesPage from './pages/FavoritesPage';
import TransactionHistoryPage from './pages/TransactionHistoryPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminStories from './pages/admin/AdminStories';
import AdminChapters from './pages/admin/AdminChapters';
import AdminUsers from './pages/admin/AdminUsers';
import AdminGenres from './pages/admin/AdminGenres';
import AdminAuthors from './pages/admin/AdminAuthors';
import AdminSubscriptionPackagePage from './pages/admin/AdminSubscriptionPackagePage';
import AdminTransactionPage from './pages/admin/AdminTransactionPage';

const GOOGLE_CLIENT_ID = '191758600715-6chb0785tbeduim7ajggfg5o3p8hsjqr.apps.googleusercontent.com';

function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <AudioProvider>
          <Router>
            <Toast />
            <ConfirmModal />
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<MainLayout />}>
                <Route index element={<HomePage />} />
                <Route path="browse" element={<BrowsePage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />
                <Route path="forgot-password" element={<ForgotPasswordPage />} />
                <Route path="reset-password" element={<ResetPasswordPage />} />
                <Route path="story/:id" element={<StoryDetailPage />} />
                <Route path="story/:storyId/chapter/:chapterId" element={<ChapterPage />} />
                <Route path="deposit" element={
                  <ProtectedRoute>
                    <DepositPage />
                  </ProtectedRoute>
                } />
                <Route path="favorites" element={
                  <ProtectedRoute>
                    <FavoritesPage />
                  </ProtectedRoute>
                } />
                <Route path="transactions" element={
                  <ProtectedRoute>
                    <TransactionHistoryPage />
                  </ProtectedRoute>
                } />
              </Route>

              {/* Admin routes — protected, require ADMIN role */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requiredRole="ADMIN">
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="stories" element={<AdminStories />} />
                <Route path="stories/:storyId/chapters" element={<AdminChapters />} />
                <Route path="genres" element={<AdminGenres />} />
                <Route path="authors" element={<AdminAuthors />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="packages" element={<AdminSubscriptionPackagePage />} />
                <Route path="transactions" element={<AdminTransactionPage />} />
              </Route>
            </Routes>
          </Router>
        </AudioProvider>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}

export default App;

