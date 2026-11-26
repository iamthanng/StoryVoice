export const confirmDialog = (message, title = 'Xác nhận') => {
  return new Promise((resolve) => {
    const handleResult = (e) => {
      window.removeEventListener('app-confirm-result', handleResult);
      resolve(e.detail);
    };
    window.addEventListener('app-confirm-result', handleResult);
    window.dispatchEvent(new CustomEvent('app-confirm', { detail: { message, title } }));
  });
};
