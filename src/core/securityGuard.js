let guardInstalled = false;

const EDITABLE_OR_RESULT_SELECTOR = 'pre, code, input, textarea, [contenteditable="true"]';

/**
 * Installs a production-only (`import.meta.env.PROD`) anti-inspection guard:
 * 1. Blocks mouse right-click (`contextmenu`) to prevent "Right-Click -> Inspect" entry,
 *    while strictly preserving mouse drag text selection (`selectstart`/`mousedown`),
 *    clipboard events (`copy`/`cut`/`paste`), and UI copy buttons on `pre`, `code`,
 *    `input`, and `textarea`.
 * 2. Suppresses direct DevTools / View-Source keyboard shortcuts:
 *    - F12
 *    - Ctrl+Shift+I / J / C / K (Windows/Linux)
 *    - Cmd+Option+I / J / C / K (macOS)
 *    - Ctrl+U / Cmd+Option+U (View Source)
 *    while explicitly preserving Ctrl/Cmd + C / V / X / A.
 */
export function installProductionInspectionGuard() {
  if (!import.meta.env.PROD) return;
  if (guardInstalled || typeof window === 'undefined') return;
  guardInstalled = true;

  // 1. Right-click ContextMenu guard (blocks "Inspect" while keeping drag-select & Ctrl+C intact)
  window.addEventListener(
    'contextmenu',
    (event) => {
      // Never clear active DOM selection inside result (`pre`, `code`) or form (`input`, `textarea`) elements
      const target = event.target;
      if (target && typeof target.closest === 'function') {
        target.closest(EDITABLE_OR_RESULT_SELECTOR);
      }
      event.preventDefault();
    },
    { capture: true }
  );

  // 2. Direct DevTools & View-Source keyboard shortcut guard
  window.addEventListener(
    'keydown',
    (event) => {
      const key = String(event.key || '').toLowerCase();
      const code = String(event.code || '');

      // Explicitly guarantee standard selection & clipboard UX (Ctrl/Cmd + A, C, V, X)
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        !event.altKey &&
        (key === 'c' ||
          key === 'v' ||
          key === 'x' ||
          key === 'a' ||
          code === 'KeyC' ||
          code === 'KeyV' ||
          code === 'KeyX' ||
          code === 'KeyA')
      ) {
        return;
      }

      const isF12 = event.key === 'F12' || code === 'F12' || event.keyCode === 123;

      const isDevToolsLetter =
        key === 'i' ||
        key === 'j' ||
        key === 'c' ||
        key === 'k' ||
        code === 'KeyI' ||
        code === 'KeyJ' ||
        code === 'KeyC' ||
        code === 'KeyK';

      const isWinDevTools =
        event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey && isDevToolsLetter;

      const isMacDevTools =
        event.metaKey && event.altKey && !event.ctrlKey && isDevToolsLetter;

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
