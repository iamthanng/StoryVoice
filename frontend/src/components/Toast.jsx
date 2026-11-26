import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const Toast = () => {
  const { t: translate } = useTranslation();
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handleToast = (e) => {
      const id = Date.now() + Math.random();
      const newToast = { id, type: 'info', ...e.detail };
      setToasts((prev) => [...prev, newToast]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    };

    window.addEventListener('app-toast', handleToast);
    return () => window.removeEventListener('app-toast', handleToast);
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-6 right-6 z-[99999] flex flex-col gap-3 max-w-md w-[calc(100vw-3rem)] pointer-events-none">
      {toasts.map((t) => {
        const isSuccess = t.type === 'success';
        const isWarning = t.type === 'warning';
        const isError = t.type === 'error';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-2xl px-4 py-3 shadow-2xl shadow-black/80 flex items-center gap-3.5 backdrop-blur-md animate-slide-in-right transition-all border ${
              isSuccess
                ? 'bg-[#12241b]/95 border-emerald-500/40 text-emerald-100'
                : isWarning
                ? 'bg-[#261d13]/95 border-amber-500/40 text-amber-100'
                : isError
                ? 'bg-[#261315]/95 border-rose-500/40 text-rose-100'
                : 'bg-[#131d2a]/95 border-blue-500/40 text-blue-100'
            }`}
          >
            {/* Circular Solid Icon */}
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-sm shadow-md ${
                isSuccess
                  ? 'bg-emerald-500 text-black shadow-emerald-500/25'
                  : isWarning
                  ? 'bg-amber-500 text-black shadow-amber-500/25 font-black'
                  : isError
                  ? 'bg-rose-500 text-white shadow-rose-500/25'
                  : 'bg-blue-500 text-white shadow-blue-500/25 font-semibold'
              }`}
            >
              {isSuccess ? '✓' : isWarning ? '!' : isError ? '✕' : 'i'}
            </div>

            {/* Toast Message */}
            <p className="text-sm font-medium leading-snug flex-1">
              {t.msg}
            </p>

            {/* Dismiss button */}
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="w-6 h-6 rounded-lg opacity-60 hover:opacity-100 hover:bg-white/10 flex items-center justify-center text-xs transition-colors flex-shrink-0 ml-1"
              aria-label={translate('toast.close')}
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default Toast;
