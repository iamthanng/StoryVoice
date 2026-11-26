import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const { login } = useContext(AuthContext);
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Đăng nhập thường
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setLoading(true);
    try {
      const response = await api.post('/auth/login', { username, password });
      const { accessToken, user: userData } = response.data.data;
      login(accessToken, userData);
      navigate('/');
    } catch (err) {
      if (err.errorCode === 'VALIDATION_FAILED' && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      } else {
        setError(err.errorCode ? t(`errors.${err.errorCode}`) : err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // Đăng nhập Google — dùng Authorization Code flow để lấy access_token,
  // sau đó gửi lên backend để backend verify qua tokeninfo
  const handleGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setGoogleLoading(true);
      setError('');
      try {
        // Lấy thông tin user từ Google userinfo endpoint
        const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });
        const userInfo = await userInfoRes.json();

        // Gửi access_token lên backend để backend tự verify
        const response = await api.post('/auth/google', {
          accessToken: tokenResponse.access_token,
          email: userInfo.email,
          name: userInfo.name,
        });
        const { accessToken: jwt, user: userData } = response.data.data;
        login(jwt, userData);
        navigate('/');
      } catch (err) {
        setError(err.response?.data?.message || t('messages.GOOGLE_LOGIN_FAILED'));
      } finally {
        setGoogleLoading(false);
      }
    },
    onError: () => {
      setError(t('messages.GOOGLE_LOGIN_CANCELLED'));
    },
  });

  return (
    <div className="flex justify-center items-center min-h-[70vh] px-4">
      <div className="bg-surface p-8 rounded-2xl shadow-2xl shadow-black/50 w-full max-w-md border border-gray-800">
        <h2 className="text-3xl font-extrabold text-center text-primary mb-2">{t('auth.login.title')}</h2>
        <p className="text-center text-textSecondary text-sm mb-6">{t('auth.login.subtitle')}</p>

        {error && (
          <div className="bg-red-500/10 border border-red-500/40 text-red-400 p-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        {/* Google Login Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading || loading}
          className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-gray-800 font-semibold py-2.5 px-4 rounded-xl border border-gray-300 transition-colors disabled:opacity-50 mb-4 shadow-sm"
        >
          {googleLoading ? (
            <span className="text-sm">{t('common.processing')}</span>
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span className="text-sm">{t('auth.login.googleButton')}</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-gray-700" />
          <span className="text-textSecondary text-xs">{t('common.or')}</span>
          <div className="flex-1 h-px bg-gray-700" />
        </div>

        {/* Username/Password Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-textSecondary text-sm mb-1">{t('auth.login.username')}</label>
            <input
              type="text"
              className="w-full bg-background border border-gray-700 rounded-lg px-4 py-2.5 text-textPrimary focus:outline-none focus:border-primary transition-colors"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t('auth.login.usernamePlaceholder')}
            />
            {fieldErrors.username && (
              <p className="text-red-500 text-xs mt-1">{t(`errors.${fieldErrors.username}`)}</p>
            )}
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-textSecondary text-sm">{t('auth.login.password')}</label>
              <Link to="/forgot-password" className="text-xs text-primary hover:underline">
                {t('auth.login.forgotPassword')}
              </Link>
            </div>
            <input
              type="password"
              className="w-full bg-background border border-gray-700 rounded-lg px-4 py-2.5 text-textPrimary focus:outline-none focus:border-primary transition-colors"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            {fieldErrors.password && (
              <p className="text-red-500 text-xs mt-1">{t(`errors.${fieldErrors.password}`)}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full bg-primary hover:bg-orange-600 text-white font-bold py-2.5 px-4 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? t('common.processing') : t('auth.login.submit')}
          </button>
        </form>

        <p className="text-center text-textSecondary text-sm mt-6">
          {t('auth.login.noAccount')}{' '}
          <Link to="/register" className="text-primary hover:underline font-medium">
            {t('auth.login.registerNow')}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
