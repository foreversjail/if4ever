let guardInstalled = false;

/**
 * Installs a lightweight, UX-non-intrusive source inspection shortcut guard in production only.
 * Strictly preserves normal UX: text dragging/selection, copy buttons, typing, and Ctrl/Cmd+C/V/X/A.
 * Quietly suppresses only direct DevTools / View-Source keyboard shortcuts:
 * - F12
 * - Ctrl+Shift+I / Cmd+Option+I
 * - Ctrl+Shift+J / Cmd+Option+J
 * - Ctrl+U / Cmd+Option+U
 */
export function installProductionInspectionGuard() {
  if (!import.meta.env.PROD) return;
  if (guardInstalled || typeof window === 'undefined') return;
  guardInstalled = true;

  window.addEventListener(
    'keydown',
    (event) => {
      const key = String(event.key || '').toLowerCase();
      const code = String(event.code || '');

      const isF12 = event.key === 'F12' || code === 'F12' || event.keyCode === 123;

      const isWinDevTools =
        event.ctrlKey &&
        event.shiftKey &&
        !event.altKey &&
        !event.metaKey &&
        (key === 'i' || key === 'j' || code === 'KeyI' || code === 'KeyJ');

      const isMacDevTools =
        event.metaKey &&
        event.altKey &&
        !event.ctrlKey &&
        (key === 'i' || key === 'j' || code === 'KeyI' || code === 'KeyJ');

      const isWinViewSource =
        event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey &&
        !event.metaKey &&
        (key === 'u' || code === 'KeyU');

      const isMacViewSource =
        event.metaKey &&
        event.altKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        (key === 'u' || code === 'KeyU');

      if (isF12 || isWinDevTools || isMacDevTools || isWinViewSource || isMacViewSource) {
        event.preventDefault();
      }
    },
    { capture: true }
  );
}
