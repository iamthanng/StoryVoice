export const toast = {
  success: (msg) => window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'success', msg } })),
  error: (msg) => window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', msg } })),
  warning: (msg) => window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'warning', msg } })),
  info: (msg) => window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'info', msg } })),
};
