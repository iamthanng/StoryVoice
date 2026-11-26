import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const ConfirmModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState({ message: '', title: '' });
  const { t } = useTranslation();

  useEffect(() => {
    const handleConfirm = (e) => {
      setConfig(e.detail);
      setIsOpen(true);
    };
    window.addEventListener('app-confirm', handleConfirm);
    return () => window.removeEventListener('app-confirm', handleConfirm);
  }, []);

  const handleAction = (result) => {
    setIsOpen(false);
    window.dispatchEvent(new CustomEvent('app-confirm-result', { detail: result }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-surface rounded-2xl border border-gray-800 shadow-2xl max-w-sm w-full overflow-hidden transform scale-100 transition-transform">
        <div className="p-6">
          <div className="w-12 h-12 rounded-full bg-orange-500/20 text-orange-400 flex items-center justify-center text-2xl mb-4 mx-auto">
            ❓
          </div>
          <h3 className="text-xl font-bold text-white text-center mb-2">
            {config.title || t('confirm.title')}
          </h3>
          <p className="text-textSecondary text-center text-sm mb-6">
            {config.message}
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => handleAction(false)}
              className="flex-1 px-4 py-2.5 rounded-lg border border-gray-700 text-textSecondary hover:text-white hover:bg-gray-800 transition-colors text-sm font-medium"
            >
              {t('confirm.cancel')}
            </button>
            <button
              onClick={() => handleAction(true)}
              className="flex-1 px-4 py-2.5 rounded-lg bg-primary hover:bg-orange-600 text-white transition-colors text-sm font-bold shadow-lg shadow-orange-950/40"
            >
              {t('confirm.ok')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
