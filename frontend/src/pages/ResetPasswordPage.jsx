import React, { useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useTranslation } from 'react-i18next';

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [isError, setIsError] = useState(false);
  const [done, setDone] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const { t } = useTranslation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    if (password !== confirm) {
      setIsError(true);
      setMsg(t('auth.resetPassword.passwordMismatch'));
      return;
    }
    if (password.length < 6) {
      setIsError(true);
      setMsg(t('auth.resetPassword.passwordTooShort'));
      return;
    }
    setLoading(true);
    setMsg('');
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      setIsError(false);
      setDone(true);
      setMsg(t('messages.RESET_PASSWORD_SUCCESS'));
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setIsError(true);
      if (err.errorCode === 'VALIDATION_FAILED' && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
        setMsg(t('messages.VALIDATION_ERROR'));
      } else {
        setMsg(err.errorCode ? t(`errors.${err.errorCode}`) : (err.message || t('messages.RESET_PASSWORD_INVALID')));
      }
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="flex justify-center items-center min-h-[70vh] px-4">
        <div className="bg-surface p-8 rounded-2xl border border-gray-800 text-center max-w-md w-full">
          <div className="text-5xl mb-3">⚠️</div>
          <h2 className="text-xl font-bold text-white mb-2">{t('auth.resetPassword.invalidLinkTitle')}</h2>
          <p className="text-textSecondary text-sm mb-4">{t('auth.resetPassword.invalidLinkSubtitle')}</p>
          <Link to="/forgot-password" className="text-primary hover:underline">{t('auth.resetPassword.forgotPasswordLink')}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center min-h-[70vh] px-4">
      <div className="bg-surface p-8 rounded-2xl shadow-2xl shadow-black/50 w-full max-w-md border border-gray-800">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🔒</div>
          <h2 className="text-2xl font-extrabold text-white">{t('auth.resetPassword.title')}</h2>
          <p className="text-textSecondary text-sm mt-1">{t('auth.resetPassword.subtitle')}</p>
        </div>

        {msg && (
          <div className={`p-3 rounded-lg mb-4 text-sm ${isError ? 'bg-red-500/10 border border-red-500/40 text-red-400' : 'bg-green-500/10 border border-green-500/40 text-green-400'}`}>
            {msg}
          </div>
        )}

        {!done && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-textSecondary text-sm mb-1">{t('auth.resetPassword.newPassword')}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.resetPassword.newPasswordPlaceholder')}
                className="w-full bg-background border border-gray-700 rounded-lg px-4 py-2.5 text-textPrimary focus:outline-none focus:border-primary transition-colors"
              />
              {fieldErrors.newPassword && (
                <p className="text-red-500 text-xs mt-1">{t(`errors.${fieldErrors.newPassword}`)}</p>
              )}
            </div>
            <div>
              <label className="block text-textSecondary text-sm mb-1">{t('auth.resetPassword.confirmPassword')}</label>
              <input
                type="password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder={t('auth.resetPassword.confirmPasswordPlaceholder')}
                className="w-full bg-background border border-gray-700 rounded-lg px-4 py-2.5 text-textPrimary focus:outline-none focus:border-primary transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-orange-600 text-white font-bold py-2.5 px-4 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? t('common.saving') : t('auth.resetPassword.submit')}
            </button>
          </form>
        )}

        {done && (
          <p className="text-center text-textSecondary text-sm mt-2">{t('auth.resetPassword.redirecting')}</p>
        )}

        <p className="text-center text-textSecondary text-sm mt-6">
          <Link to="/login" className="text-primary hover:underline">{t('auth.resetPassword.backToLogin')}</Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
